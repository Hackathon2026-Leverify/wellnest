/** Draws build/icon.png from the site's logo. Run "npm run icon" if app/icon.svg changes. */
const { app, BrowserWindow } = require("electron");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

app.commandLine.appendSwitch("force-device-scale-factor", "1");
app.whenReady().then(async () => {
  const svg = readFileSync(join(__dirname, "..", "app", "icon.svg")).toString("base64");
  const win = new BrowserWindow({ width: 512, height: 512, useContentSize: true, show: false, frame: false, transparent: true, webPreferences: { offscreen: true } });
  const html = `<body style="margin:0;background:transparent"><img style="display:block;width:512px;height:512px" src="data:image/svg+xml;base64,${svg}">`;
  await win.loadURL("data:text/html;base64," + Buffer.from(html).toString("base64"));
  await new Promise((done) => setTimeout(done, 500));
  writeFileSync(join(__dirname, "build", "icon.png"), (await win.webContents.capturePage()).resize({ width: 512, height: 512 }).toPNG());
  app.quit();
});
