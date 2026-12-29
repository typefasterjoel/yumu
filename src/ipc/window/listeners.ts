import { albumArtListeners } from "@ipc/helpers/album-art"
import { discordListeners } from "@ipc/helpers/discord"
import { mediaKeysListeners } from "@ipc/helpers/media-keys"
import { CLOSE_WINDOW, MAX_WINDOW, MIN_WINDOW, YOUTUBE_PRELOAD_SCRIPT } from "@ipc/types"
import { audioEventListeners } from "@ipc/window/audio"
import { app, ipcMain, systemPreferences, type BrowserWindow } from "electron"
import path from "node:path"
import { pathToFileURL } from "node:url"

export function windowEventListeners(mainWindow: BrowserWindow) {
  ipcMain.handle(MIN_WINDOW, () => {
    mainWindow.minimize()
  })

  ipcMain.handle(MAX_WINDOW, () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
  })

  ipcMain.handle(CLOSE_WINDOW, () => {
    app.quit()
  })

  ipcMain.handle(YOUTUBE_PRELOAD_SCRIPT, () => {
    let preloadPath
    const preloadName = "youtube.js"

    if (process.env.NODE_ENV === "development") {
      preloadPath = path.join(app.getAppPath(), "out", "preload", preloadName)
    } else {
      preloadPath = path.join(__dirname, "..", "preload", preloadName)
    }

    return pathToFileURL(preloadPath).toString()
  })

  // Discord
  discordListeners()

  // Audio
  audioEventListeners()

  // Album art
  albumArtListeners()

  // Media keys
  mediaKeysListeners()

  // macOS accessibility
  ipcMain.handle("request-mac-accessibility-warning-dialog", () => {
    if (process.platform === "darwin") {
      systemPreferences.isTrustedAccessibilityClient(true)
    }
  })
}
