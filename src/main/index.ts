import { app, shell, BrowserWindow, ipcMain } from "electron"
import { join } from "path"
import { electronApp, optimizer, is } from "@electron-toolkit/utils"
import icon from "../../resources/icon.png?asset"
import { windowEventListeners } from "@ipc/window/listeners"
import { setAudioMainWindow } from "@ipc/window/audio"
import {
  setMediaKeysMainWindow,
  registerMediaKeys,
  unregisterMediaKeys
} from "@ipc/helpers/media-keys"

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    frame: false,
    title: "Yumu / Unofficial YouTube Music Desktop Application",
    titleBarStyle: "hiddenInset",
    ...(process.platform === "linux" ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, "../preload/preload.js"),
      sandbox: false,
      contextIsolation: true,
      webviewTag: true
    }
  })

  if (process.platform === "darwin") {
    mainWindow.setWindowButtonVisibility(false)
  }

  setAudioMainWindow(mainWindow)
  setMediaKeysMainWindow(mainWindow)

  mainWindow.on("closed", () => {
    setMediaKeysMainWindow(null)
  })

  mainWindow.on("ready-to-show", () => {
    mainWindow.show()
    if (is.dev) {
      mainWindow.webContents.openDevTools()
    }
    registerMediaKeys()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: "deny" }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"])
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"))
  }

  windowEventListeners(mainWindow)
}

function appendFeatureSwitch(
  flag: "enable-features" | "disable-features",
  features: string[]
): void {
  const existing = app.commandLine
    .getSwitchValue(flag)
    .split(",")
    .map((feature) => feature.trim())
    .filter(Boolean)
  app.commandLine.appendSwitch(flag, Array.from(new Set([...existing, ...features])).join(","))
}

if (process.platform === "linux") {
  app.setDesktopName("com.yumu.app.desktop")
  appendFeatureSwitch("enable-features", ["MediaSessionService", "HardwareMediaKeyHandling"])
} else {
  appendFeatureSwitch("disable-features", ["MediaSessionService"])
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId("com.yumu.app")

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on("browser-window-created", (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on("ping", () => console.log("pong"))

  app.on("activate", function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  ipcMain.handle("restart-app", async () => {
    app.quit()
  })

  createWindow()
})

app.on("will-quit", () => {
  unregisterMediaKeys()
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", () => {
  app.quit()
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
