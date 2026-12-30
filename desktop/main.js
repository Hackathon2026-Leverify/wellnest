const { app, BrowserWindow, dialog, ipcMain, Menu, session, shell } = require("electron");
const { join } = require("node:path");
const { startReminders } = require("./reminders");
const { startSignIn } = require("./sign-in");
const { startUpdates } = require("./updates");

/** The live site this app shows. Change it here if the address changes, then build again. */
const LIVE = "https://desk-bloom.netlify.app/";
// While developing, DESKBLOOM_SITE can point at a local copy and DESKBLOOM_DATA keeps test data apart. The installed app ignores both.
const SITE = (!app.isPackaged && process.env.DESKBLOOM_SITE) || LIVE;
const ORIGIN = new URL(SITE).origin;
if (!app.isPackaged && process.env.DESKBLOOM_DATA) app.setPath("userData", process.env.DESKBLOOM_DATA);

let win, reminders, updates, signIn, quitting = false;

const onSite = (url) => {
  try { return new URL(url).origin === ORIGIN; } catch { return false; }
};

/** Other websites and email links open in the person's normal browser. */
const openOutside = (url) => {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
};

function createWindow(url = SITE) {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 400,
    minHeight: 600,
    title: "DeskBloom",
    backgroundColor: "#fff8f2",
    icon: join(__dirname, "build", "icon.png"),
    webPreferences: { preload: join(__dirname, "site-preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  const page = win.webContents;

  page.setWindowOpenHandler(({ url }) => {
    if (onSite(url)) win.loadURL(url);
    else openOutside(url);
    return { action: "deny" };
  });
  const keepOnSite = (event) => {
    if (!event.isMainFrame || onSite(event.url)) return;
    event.preventDefault();
    openOutside(event.url);
  };
  page.on("will-navigate", keepOnSite);
  page.on("will-redirect", keepOnSite);

  // -3 means a newer page load replaced this one, which isn't a failure.
  page.on("did-fail-load", (_event, code, _text, url, isMainFrame) => {
    if (isMainFrame && code !== -3 && onSite(url)) win.loadFile("offline.html");
  });

  // Closing the window keeps the reminders going. Quit is in the tray menu.
  win.on("close", (event) => {
    if (quitting || !reminders) return;
    event.preventDefault();
    win.hide();
    reminders.windowHidden();
  });
  win.on("closed", () => { win = undefined; });
  win.setMenuBarVisibility(false);
  win.loadURL(url);
}

/** Brings the window to the front, on a given page if there is one. */
function showSite(path) {
  const url = path && new URL(path, SITE).href;
  if (!win) return createWindow(url);
  if (url) win.loadURL(url);
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId("app.deskbloom.desktop");
  // Opening the app again, or a deskbloom:// link, arrives here.
  app.on("second-instance", async (_event, argv) => { if (!(await signIn?.open(argv))) showSite(); });
  app.on("before-quit", () => { quitting = true; });
  app.on("window-all-closed", () => {}); // Stays in the tray.
  app.whenReady().then(() => {
    // Hidden, but keeps the usual shortcuts: reload, zoom, copy and paste.
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: "editMenu" },
      { label: "View", submenu: [{ role: "reload" }, { type: "separator" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "togglefullscreen" }] },
    ]));
    // Copy buttons need the clipboard. Nothing else, such as the camera or location, is allowed.
    session.defaultSession.setPermissionRequestHandler((_page, permission, answer) => answer(permission === "clipboard-sanitized-write"));
    updates = startUpdates({ busy: () => !!win?.isVisible() || reminders.showing(), changed: () => reminders.redraw() });
    reminders = startReminders({ site: SITE, showSite, updates });
    signIn = startSignIn({ site: SITE, showSite, failed: () => dialog.showMessageBox(win, { type: "info", title: "DeskBloom", message: "That sign-in didn't go through.", detail: "Choose Continue with my browser to try again." }) });
    // Only the live site itself, in this window, may use these.
    const fromSite = (event) => event.sender === win?.webContents && event.senderFrame === win.webContents.mainFrame && onSite(event.senderFrame.url);
    ipcMain.on("shift", (event, shift) => { if (fromSite(event)) reminders.siteShift(shift); });
    ipcMain.on("sign-in", (event, automatic) => { if (fromSite(event)) signIn.begin(automatic); });
    ipcMain.on("setup", (event) => { event.returnValue = fromSite(event) ? signIn.takeSetup() : null; });
    // Windows starts it with --hidden and an update with --updated, so neither opens a window by itself.
    if (!process.argv.includes("--hidden") && !process.argv.includes("--updated")) createWindow();
  });
}
