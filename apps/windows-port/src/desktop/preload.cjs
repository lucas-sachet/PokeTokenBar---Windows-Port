const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("pokeTokenBar", {
  refreshCompanion: () => ipcRenderer.invoke("companion:refresh"),
})
