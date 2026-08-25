import { app, BrowserWindow, ipcMain } from "electron"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createProductionCompanionRefresh } from "../progress/create-production-companion-refresh.js"

const desktopDirectory = path.dirname(fileURLToPath(import.meta.url))
const refreshCompanion = createProductionCompanionRefresh()

ipcMain.handle("companion:refresh", () => refreshCompanion())

function createCompanionWindow(): void {
  const window = new BrowserWindow({
    width: 360,
    height: 520,
    resizable: false,
    title: "PokeTokenBar",
    webPreferences: {
      preload: path.join(desktopDirectory, "../../../src/desktop/preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  const developmentUrl = process.env.ELECTRON_START_URL?.trim() ?? ""
  if (developmentUrl.length > 0) {
    void window.loadURL(developmentUrl)
    return
  }

  void window.loadFile(path.join(desktopDirectory, "../../renderer/index.html"))
}

app.whenReady().then(() => {
  createCompanionWindow()
})

app.on("window-all-closed", () => {
  app.quit()
})
