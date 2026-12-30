/** Keeps the app up to date from the GitHub releases. */
const { app, powerMonitor } = require("electron");
const { writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { autoUpdater } = require("electron-updater");

const HOURS = 1, QUIET_SECS = 120;

function startUpdates({ busy, changed }) {
  let ready = null, checking = false, news = "";
  const install = () => { if (ready) autoUpdater.quitAndInstall(true, true); }; // Silent, then opens again.
  const check = async () => {
    if (checking || ready) return;
    checking = true;
    news = "checking for updates";
    changed();
    // Being offline, or having no release yet, is normal. It tries again later.
    await autoUpdater.checkForUpdates().then(async (r) => {
      if (r?.isUpdateAvailable) { news = `downloading ${r.updateInfo.version}`; changed(); }
      await r?.downloadPromise;
      news = `up to date, checked ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    }).catch((e) => { news = "couldn't check for updates"; console.error("Update check:", e.message); });
    checking = false;
    changed();
  };
  // While developing, DESKBLOOM_UPDATES can point at a folder served over http.
  const test = !app.isPackaged && process.env.DESKBLOOM_UPDATES;
  if (app.isPackaged || test) {
    if (test) {
      const config = join(app.getPath("userData"), "test-update.yml");
      writeFileSync(config, `provider: generic\nurl: ${test}\nupdaterCacheDirName: deskbloom-test\n`);
      autoUpdater.updateConfigPath = config;
      autoUpdater.forceDevUpdateConfig = true;
    }
    autoUpdater.on("error", () => {}); // Also reported by check().
    autoUpdater.on("update-downloaded", (info) => { ready = info.version; console.log("Update ready:", ready); changed(); });
    setTimeout(check, 3000);
    setInterval(check, HOURS * 3_600_000);
    // The app rarely quits, so it doesn't wait for that: it updates when no window or popup is open and nobody is typing.
    if (!test) setInterval(() => { if (ready && !busy() && powerMonitor.getSystemIdleTime() >= QUIET_SECS) install(); }, 30_000);
  }
  /** One line for the menu and the settings. */
  const text = () => `Version ${app.getVersion()}${ready ? `, ${ready} is ready and installs by itself` : news && `, ${news}`}`;
  return { version: () => ready, install, check, text };
}

module.exports = { startUpdates };
