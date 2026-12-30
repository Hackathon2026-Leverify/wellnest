/** What the DeskBloom site can ask the app. main.js checks that it's really the site asking. */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("deskbloomApp", {
  setShift: (shift) => ipcRenderer.send("shift", shift),
  signIn: (automatic) => ipcRenderer.send("sign-in", automatic === true),
  takeSetup: () => ipcRenderer.sendSync("setup"),
});
