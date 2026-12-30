/** Signs the app in with the account from the person's browser, so nobody types a password twice. */
const { app, session, shell } = require("electron");
const { createHash, randomBytes } = require("node:crypto");
const { existsSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const SCHEME = "deskbloom", WAITS = 15 * 60_000;

function startSignIn({ site, showSite, failed }) {
  let asked = null, setup = null;
  if (app.isPackaged) app.setAsDefaultProtocolClient(SCHEME);
  return {
    /** Opens the browser. The secret stays here: only its hash goes along, and the code that comes back needs both. */
    begin(automatic) {
      const once = join(app.getPath("userData"), "asked-browser.json");
      if (automatic) {
        if (existsSync(once)) return;
        try { writeFileSync(once, "true"); } catch { return; }
      }
      const verifier = randomBytes(32).toString("base64url");
      asked = { verifier, at: Date.now() };
      const url = `${site}connect-app?app=${createHash("sha256").update(verifier).digest("base64url")}`;
      if (!app.isPackaged && process.env.DESKBLOOM_NO_BROWSER) return console.log("Browser:", url);
      shell.openExternal(url);
    },
    /** Handles a deskbloom:// link among a program's arguments. True if there was one. */
    async open(argv) {
      const link = argv.find((a) => a.startsWith(`${SCHEME}://`));
      if (!link) return false;
      const was = asked;
      let url;
      try { url = new URL(link); } catch { showSite(); return true; }
      // Any web page can open such a link. Without a request from this app moments ago, it only brings the window up.
      if (url.host !== "connect" || !was || Date.now() - was.at > WAITS) { showSite(); return true; }
      const ok = await session.defaultSession.fetch(`${site}connect-app/session`, {
        method: "POST", credentials: "include", headers: { "content-type": "application/json", "x-deskbloom-app": "1" },
        body: JSON.stringify({ code: url.searchParams.get("code"), verifier: was.verifier }), signal: AbortSignal.timeout(20_000),
      }).then((r) => r.ok, () => false);
      if (!ok) { showSite(); failed(); return true; }
      asked = null;
      setup = (url.searchParams.get("setup") ?? "").slice(0, 4000) || null;
      showSite("/");
      return true;
    },
    takeSetup() { const s = setup; setup = null; return s; },
  };
}

module.exports = { startSignIn };
