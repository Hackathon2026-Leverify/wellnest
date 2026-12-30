/** The one thing the DeskBloom site can tell the app: the shift given at sign-up. main.js checks that it's really the site asking. */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("deskbloomApp", { setShift: (shift) => ipcRenderer.send("shift", shift) });
