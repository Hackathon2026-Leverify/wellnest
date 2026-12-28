const { app, BrowserWindow, Menu, session, shell } = require("electron");
const { join } = require("node:path");

/** The live site this app shows. Change it here if the address changes, then build again. */
const SITE = "https://wellnestverse.netlify.app/";
const ORIGIN = new URL(SITE).origin;

let win;

const onSite = (url) => {
  try { return new URL(url).origin === ORIGIN; } catch { return false; }
};

/** Other websites and email links open in the person's normal browser. */
const openOutside = (url) => {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
};

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 400,
    minHeight: 600,
    title: "DeskBloom",
    backgroundColor: "#fff8f2",
    icon: join(__dirname, "build", "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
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

  win.on("closed", () => { win = undefined; });
  win.loadURL(SITE);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId("app.deskbloom.desktop");
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    // Hidden, but keeps the usual shortcuts: reload, zoom, copy and paste.
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { role: "editMenu" },
      { label: "View", submenu: [{ role: "reload" }, { type: "separator" }, { role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "togglefullscreen" }] },
    ]));
    // Copy buttons need the clipboard. Nothing else, such as the camera or location, is allowed.
    session.defaultSession.setPermissionRequestHandler((_page, permission, answer) => answer(permission === "clipboard-sanitized-write"));
    createWindow();
    win.setMenuBarVisibility(false);
  });
}
