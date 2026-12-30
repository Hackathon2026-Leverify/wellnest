/** Runs the rules in engine.mjs against the real clock, and shows the tray icon, the popup and the reminder settings. */
const { app, BrowserWindow, ipcMain, Menu, nativeImage, powerMonitor, screen, Tray } = require("electron");
const { readFileSync, renameSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { act, clean, KINDS, restore, shiftFrom, shiftOf, SNOOZES, summary, tick, view } = require("./engine.mjs");

const WIDTH = 372, EDGE = 16;
const ICON = join(__dirname, "build", "icon.png");
const PREFS = { preload: join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true };

// For trying it out while developing: a faster clock, and pretending someone is typing. The installed app ignores both.
const test = app.isPackaged ? {} : { speed: Number(process.env.DESKBLOOM_SPEED), idle: process.env.DESKBLOOM_IDLE };

function startReminders({ site, showSite, updates }) {
  const file = (name) => join(app.getPath("userData"), name);
  const read = (name) => { try { return JSON.parse(readFileSync(file(name), "utf8")); } catch { return null; } };
  const write = (name, value) => {
    // Written beside the old file and then swapped, so a crash halfway can't leave half a file.
    try { writeFileSync(file(`${name}.tmp`), JSON.stringify(value)); renameSync(file(`${name}.tmp`), file(name)); return true; }
    catch (e) { console.error(`Could not save ${name}:`, e.message); return false; }
  };

  const began = Date.now();
  const clock = () => (test.speed ? began + (Date.now() - began) * test.speed : Date.now());
  const idle = () => (test.idle === undefined ? powerMonitor.getSystemIdleTime() : Number(test.idle));

  let cfg = clean(read("reminders.json"));
  let state = restore(read("today.json"));
  let locked = false, shown = null, saved = 0, told = false, settings;

  /* The popup */
  const popup = new BrowserWindow({
    width: WIDTH, height: 220, show: false, frame: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, title: "DeskBloom reminder", icon: ICON, backgroundColor: "#ffffff",
    webPreferences: { ...PREFS, backgroundThrottling: false },
  });
  popup.on("close", (event) => { if (!leaving) event.preventDefault(); }); // Alt+F4 shouldn't lose the reminder.
  popup.loadFile(join(__dirname, "windows", "popup.html"));
  popup.webContents.once("did-finish-load", () => { shown = null; draw(); });

  function draw() {
    const v = cfg.ready || state.open ? view(state, cfg) : null;
    const key = v?.key ?? null;
    if (key !== shown) {
      shown = key;
      if (v) popup.webContents.send("view", v); // It answers with its height, and is shown then.
      else popup.hide();
    }
    drawTray();
  }
  function place(height) {
    const { workArea: a } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const h = Math.min(Math.max(120, Math.ceil(height)), a.height - EDGE * 2);
    popup.setBounds({ x: a.x + a.width - WIDTH - EDGE, y: a.y + a.height - h - EDGE, width: WIDTH, height: h });
    if (!popup.isVisible()) popup.showInactive(); // Never takes the keyboard from what someone is typing in.
  }

  /* The clock */
  function step() {
    if (!cfg.ready && !state.open && !Object.keys(state.due).length) return drawTray(); // Nothing runs until the work hours are confirmed.
    state = tick(state, { now: clock(), idle: idle(), locked }, cfg);
    if (Date.now() - saved > 30_000) keep();
    draw();
  }
  const keep = () => { saved = Date.now(); write("today.json", state); };
  function perform(name, value) {
    state = act(state, name, value, clock(), cfg);
    keep();
    draw();
  }

  async function begin() {
    const v = view(state, cfg);
    if (!v || v.kind === "water" || v.stage !== "ask") return;
    if (v.short) return perform("start");
    const up = await fetch(site, { method: "HEAD", signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false);
    if (view(state, cfg)?.key !== v.key) return; // Snoozed, or timed out, while waiting for the answer.
    perform("start", up ? null : "short");
    if (up) showSite(v.path);
  }

  /* The tray */
  const tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 32, height: 32, quality: "best" }));
  tray.on("click", () => showSite());
  let menuKey = "";
  function drawTray() {
    const now = clock(), paused = now < state.paused;
    const line = cfg.ready ? summary(state, cfg, now) : "Reminders aren't set up yet";
    const key = [line, paused, cfg.ready, cfg.water, updates.version(), updates.text()].join("|");
    if (key === menuKey) return;
    menuKey = key;
    tray.setToolTip(`DeskBloom\n${line}`);
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: line, enabled: false },
      { type: "separator" },
      ...(updates.version() ? [{ label: `Restart to update to ${updates.version()}`, click: () => updates.install() }] : []),
      { label: "Open DeskBloom", click: () => showSite() },
      { label: "Take a break now", click: () => perform("remind", "move") },
      { label: "Focus exercise now", click: () => perform("remind", "focus") },
      ...(cfg.water ? [{ label: "I drank a glass of water", click: () => perform("glass") }] : []),
      paused ? { label: "Turn reminders back on", click: () => perform("resume") } : { label: "Pause for an hour", enabled: cfg.ready, click: () => perform("pause", 60) },
      { type: "separator" },
      { label: "Reminder settings", click: () => openSettings() },
      { type: "separator" },
      { label: updates.text(), enabled: false },
      { label: "Check for updates", click: () => updates.check() },
      { label: "Quit DeskBloom", click: () => app.quit() },
    ]));
  }

  /* Settings */
  function openSettings(first = false) {
    if (settings) { settings.show(); return settings.focus(); }
    settings = new BrowserWindow({ width: 560, height: 720, minWidth: 420, minHeight: 480, title: "Reminder settings", icon: ICON, backgroundColor: "#f8f6fc", show: false, webPreferences: PREFS });
    settings.setMenuBarVisibility(false);
    settings.once("ready-to-show", () => settings.show());
    settings.on("closed", () => { settings = undefined; });
    settings.loadFile(join(__dirname, "windows", "settings.html"), first ? { query: { first: "1" } } : undefined);
  }

  // Only this app's own two windows may use these.
  const ours = (event) => [popup, settings].some((w) => w && !w.isDestroyed() && w.webContents === event.sender) && event.senderFrame?.url.startsWith("file:");
  ipcMain.on("act", (event, name, value) => {
    if (!ours(event)) return;
    if (name === "start") begin();
    else if (name === "done" || (name === "remind" && KINDS.includes(value)) || (name === "snooze" && SNOOZES.includes(value))) perform(name, value);
  });
  ipcMain.on("size", (event, height) => { if (ours(event) && shown && Number.isFinite(height)) place(height); });
  ipcMain.handle("settings", (event) => (ours(event) ? cfg : null));
  // Lets the settings window say why nothing is coming, for example when this computer's clock is set to another time zone.
  ipcMain.handle("status", (event) => {
    if (!ours(event)) return null;
    const now = clock();
    return { version: updates.text(), ready: cfg.ready, working: !!shiftOf(now, cfg), paused: now < state.paused, time: new Date(now).toLocaleString([], { weekday: "long", hour: "2-digit", minute: "2-digit" }) };
  });
  function apply(value) {
    const next = clean({ ...value, ready: true });
    if (!write("reminders.json", next)) return false;
    cfg = next;
    if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: cfg.startup, args: ["--hidden"] });
    step();
    return true;
  }
  ipcMain.handle("save", (event, value) => ours(event) && apply(value));

  powerMonitor.on("lock-screen", () => { locked = true; step(); });
  powerMonitor.on("unlock-screen", () => { locked = false; step(); });
  powerMonitor.on("resume", step);
  let leaving = false;
  app.on("before-quit", () => { leaving = true; keep(); });
  setInterval(step, 2000);
  drawTray();

  // Says once that the app has updated itself.
  const was = read("version.json"), version = app.getVersion();
  if (was !== version) write("version.json", version);
  if (was ? was !== version : process.argv.includes("--updated")) tray.displayBalloon({ title: "DeskBloom updated itself", content: `You now have version ${version}. There's nothing to do.`, iconType: "info" });

  return {
    showing: () => !!state.open,
    redraw: drawTray,
    /** The shift from the site. It's used when it changes there, so one set in the reminder settings afterwards stays. */
    siteShift(value) {
      if (value === null) { if (!cfg.ready) openSettings(true); return; } // Signed up before the site asked.
      const s = shiftFrom(value), old = read("site-shift.json");
      if (!s || JSON.stringify(s) === JSON.stringify(old)) return;
      const first = !cfg.ready;
      if (!apply({ ...cfg, ...s })) return;
      write("site-shift.json", s);
      if (first) return openSettings(true); // They're on already. This shows them, to check and change.
      settings?.reload();
      tray.displayBalloon({ title: "Your shift was updated", content: `Reminders come from ${s.start} to ${s.end} on your work days. To change this, right-click the DeskBloom icon near the clock.`, iconType: "info" });
    },
    /** Says once where the app went when its window is closed. */
    windowHidden() {
      if (told || read("told.json")) return;
      told = true;
      write("told.json", true);
      tray.displayBalloon({ title: "DeskBloom is still running", content: "Your reminders keep going. Right-click the DeskBloom icon near the clock to pause or quit.", iconType: "info" });
    },
  };
}

module.exports = { startReminders };
