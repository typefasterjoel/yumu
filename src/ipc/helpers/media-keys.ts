import { BrowserWindow, globalShortcut, ipcMain, systemPreferences } from "electron"
import {
  GET_LINUX_MEDIA_KEYS_STATUS,
  MEDIA_NEXT_TRACK,
  MEDIA_PLAY_PAUSE,
  MEDIA_PREVIOUS_TRACK,
  TOGGLE_LINUX_MEDIA_KEYS,
  type LinuxMediaKeysToggleResult
} from "@ipc/types"
import {
  isLinuxPortalShortcutsActive,
  registerLinuxPortalShortcuts,
  unregisterLinuxPortalShortcuts
} from "@ipc/helpers/linux-portal-shortcuts"

let mainWindow: BrowserWindow | null = null

export function setMediaKeysMainWindow(window: BrowserWindow | null) {
  mainWindow = window
}

function sendMediaEventToWindow(event: string) {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.webContents.send(event)
}

export function registerMediaKeys() {
  if (!mainWindow) {
    console.error("Main window not set for media keys")
    return
  }

  if (process.platform === "linux") {
    return
  }

  if (process.platform === "darwin") {
    const trusted = systemPreferences.isTrustedAccessibilityClient(false)
    if (!trusted) {
      mainWindow.webContents.send("invoke-mac-accessibility-warning-dialog")
      return
    }
  }

  const shortcuts = [
    {
      accelerator: "MediaPlayPause",
      event: MEDIA_PLAY_PAUSE,
      description: "Play/Pause"
    },
    {
      accelerator: "MediaNextTrack",
      event: MEDIA_NEXT_TRACK,
      description: "Next Track"
    },
    {
      accelerator: "MediaPreviousTrack",
      event: MEDIA_PREVIOUS_TRACK,
      description: "Previous Track"
    }
  ]

  let registeredCount = 0

  shortcuts.forEach(({ accelerator, event }) => {
    if (globalShortcut.isRegistered(accelerator)) {
      registeredCount++
      return
    }

    const success = globalShortcut.register(accelerator, () => {
      sendMediaEventToWindow(event)
    })

    if (success) {
      registeredCount++
    }
  })

  console.log(`Media keys registered: ${registeredCount}/${shortcuts.length}`)
}

export function mediaKeysListeners() {
  ipcMain.handle(
    TOGGLE_LINUX_MEDIA_KEYS,
    async (_, enabled: boolean): Promise<LinuxMediaKeysToggleResult> => {
      if (process.platform !== "linux") {
        return { success: false, error: "Only supported on Linux" }
      }

      if (enabled) {
        return registerLinuxPortalShortcuts(sendMediaEventToWindow)
      }

      await unregisterLinuxPortalShortcuts()
      return { success: true }
    }
  )

  ipcMain.handle(GET_LINUX_MEDIA_KEYS_STATUS, () => {
    return isLinuxPortalShortcutsActive()
  })
}

export function unregisterMediaKeys() {
  globalShortcut.unregisterAll()
  void unregisterLinuxPortalShortcuts()
  console.log("All media keys unregistered")
}
