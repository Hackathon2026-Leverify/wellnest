/** The only things the popup and the reminder settings can ask the app to do. The DeskBloom site itself doesn't get this. */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("bloom", {
  onView: (show) => ipcRenderer.on("view", (_event, view) => show(view)),
  act: (name, value) => ipcRenderer.send("act", name, value),
  size: (height) => ipcRenderer.send("size", height),
  settings: () => ipcRenderer.invoke("settings"),
  status: () => ipcRenderer.invoke("status"),
  save: (settings) => ipcRenderer.invoke("save", settings),
});
