import {
  LOCAL_AUDIO_DEVICE_KEY,
  LOCAL_DISCORD_SETTING,
  LOCAL_LINUX_MEDIA_KEYS_SETTING,
  type AudioDevice
} from "@ipc/types"
import { useUiStore } from "@ipc/stores/ui-store"
import { Badge } from "@renderer/components/ui/badge"
import { Button } from "@renderer/components/ui/button"
import { Label } from "@renderer/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@renderer/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@renderer/components/ui/select"
import { Switch } from "@renderer/components/ui/switch"
import { HeadphonesIcon, KeyboardIcon, Settings2Icon, SwatchBookIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { LiaDiscord } from "react-icons/lia"
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip"

const isLinux = window.electron.process.platform === "linux"

function Settings() {
  const [isDiscordEnabled, setIsDiscordEnabled] = useState(() => {
    return localStorage.getItem(LOCAL_DISCORD_SETTING) === "true"
  })
  const [isLinuxMediaKeysEnabled, setIsLinuxMediaKeysEnabled] = useState(() => {
    return localStorage.getItem(LOCAL_LINUX_MEDIA_KEYS_SETTING) === "true"
  })
  const [linuxMediaKeysPending, setLinuxMediaKeysPending] = useState(false)
  const [linuxMediaKeysError, setLinuxMediaKeysError] = useState<string | null>(null)
  const isYumuUIEnabled = useUiStore((s) => s.customUiEnabled)
  const setCustomUiEnabled = useUiStore((s) => s.setCustomUiEnabled)

  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([])
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<AudioDevice["deviceId"]>("")

  const updateAudioDevicesState = useCallback((devices: AudioDevice[]) => {
    if (devices.length) {
      setAudioDevices(devices)
      const localStorageDevice = localStorage.getItem(LOCAL_AUDIO_DEVICE_KEY) || ""
      const deviceExists = devices.some((device) => device.deviceId === localStorageDevice)
      if (deviceExists) {
        setSelectedAudioDevice(localStorageDevice)
        window.yumu.setAudioDevice(localStorageDevice)
      }
    }
  }, [])

  useEffect(() => {
    let ignore = false

    const fetchAudioDevices = async () => {
      try {
        if (window.yumu) {
          const devices = await window.yumu.getAudioDevices()

          if (!ignore) updateAudioDevicesState(devices)
        }
      } catch (error) {
        console.error("Failed to fetch audio devices:", error)
        if (!ignore) updateAudioDevicesState([])
      }
    }
    fetchAudioDevices()
    let cleanupListener
    if (window.yumu && window.yumu.onAudioDevicesReady) {
      cleanupListener = window.yumu.onAudioDevicesReady((devices) => {
        updateAudioDevicesState(devices)
      })
    }

    const enableDiscord = async () => {
      const discordStatus = await window.yumu.getDiscordStatus()
      const discordEnabled = localStorage.getItem(LOCAL_DISCORD_SETTING) === "true"
      if (discordEnabled && !discordStatus) {
        await window.yumu.toggleDiscordPresence(discordEnabled)
      }
    }
    enableDiscord()

    const syncLinuxMediaKeys = async () => {
      if (!isLinux || !window.yumu) return
      const active = await window.yumu.getLinuxMediaKeysStatus()
      const enabled = localStorage.getItem(LOCAL_LINUX_MEDIA_KEYS_SETTING) === "true"
      if (enabled && !active) {
        const result = await window.yumu.toggleLinuxMediaKeys(true)
        if (ignore) return
        if (!result.success) {
          setIsLinuxMediaKeysEnabled(false)
          if (result.canceled) {
            localStorage.setItem(LOCAL_LINUX_MEDIA_KEYS_SETTING, "false")
          } else if (result.error) {
            setLinuxMediaKeysError(result.error)
          }
        }
      }
    }
    syncLinuxMediaKeys()

    return () => {
      ignore = true
      if (cleanupListener) {
        cleanupListener()
      }
    }
  }, [updateAudioDevicesState])

  const handleToggleDiscord = async (checked: boolean) => {
    setIsDiscordEnabled(checked)
    localStorage.setItem(LOCAL_DISCORD_SETTING, String(checked))
    if (window.yumu) {
      window.yumu.toggleDiscordPresence(checked)
    }
  }

  const handleToggleLinuxMediaKeys = async (checked: boolean) => {
    if (!window.yumu) return
    setLinuxMediaKeysError(null)
    setLinuxMediaKeysPending(true)
    try {
      const result = await window.yumu.toggleLinuxMediaKeys(checked)
      if (result.success) {
        setIsLinuxMediaKeysEnabled(checked)
        localStorage.setItem(LOCAL_LINUX_MEDIA_KEYS_SETTING, String(checked))
      } else {
        setIsLinuxMediaKeysEnabled(false)
        localStorage.setItem(LOCAL_LINUX_MEDIA_KEYS_SETTING, "false")
        if (!result.canceled && result.error) {
          setLinuxMediaKeysError(result.error)
        }
      }
    } catch (error) {
      setIsLinuxMediaKeysEnabled(false)
      localStorage.setItem(LOCAL_LINUX_MEDIA_KEYS_SETTING, "false")
      setLinuxMediaKeysError(error instanceof Error ? error.message : String(error))
    } finally {
      setLinuxMediaKeysPending(false)
    }
  }

  const handleAudioDeviceChange = async (deviceId: AudioDevice["deviceId"] | null) => {
    if (deviceId === null) return
    setSelectedAudioDevice(deviceId)
    localStorage.setItem(LOCAL_AUDIO_DEVICE_KEY, deviceId)
    if (window.yumu) {
      await window.yumu.setAudioDevice(deviceId)
    }
  }

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button variant="ghost" size="icon-sm">
                  <Settings2Icon className="size-4" />
                </Button>
              }
            />
          }
        />
        <TooltipContent side="bottom">Settings</TooltipContent>
      </Tooltip>
      <PopoverContent className="-mt-2 w-80" align="end" side="bottom">
        <div className="flex flex-col gap-5 divide-y">
          <div className="flex flex-col pb-4">
            <h2 className="text-lg font-semibold">Settings</h2>
            <h3 className="text-muted-foreground text-sm">Configure Yumu Settings</h3>
          </div>
          <div className="flex flex-col gap-2 pb-4">
            <div className="flex flex-col">
              <h4 className="flex items-center gap-2 font-medium">
                <HeadphonesIcon className="size-4" />
                Audio Output
              </h4>
              <h5 className="text-muted-foreground mt-1 text-xs">
                Select the audio output device for Yumu
              </h5>
            </div>
            <Select
              itemToStringLabel={(item) =>
                audioDevices.find((d) => d.deviceId === item)?.label ?? item
              }
              value={selectedAudioDevice}
              onValueChange={handleAudioDeviceChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select Audio Output" />
              </SelectTrigger>
              <SelectContent side="top" align="start" className="min-w-fit">
                {audioDevices.map((device) => (
                  <SelectItem key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2 pb-4">
            <div className="flex flex-col">
              <h4 className="flex items-center gap-2 font-medium">
                <LiaDiscord className="size-4" />
                Discord
              </h4>
              <h5 className="text-muted-foreground mt-1 text-xs">
                Update Discord status with song information
              </h5>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <Switch
                id="discord-rich-presence"
                checked={isDiscordEnabled}
                onCheckedChange={handleToggleDiscord}
              />
              <Label htmlFor="discord-rich-presence">Enable Discord Rich Presence</Label>
            </div>
          </div>
          {isLinux && (
            <div className="flex flex-col gap-2 pb-4">
              <div className="flex flex-col">
                <h4 className="flex items-center gap-2 font-medium">
                  <KeyboardIcon className="size-4" />
                  Dedicated Media Keys
                </h4>
                <h5 className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  Route the media keys to go straight to Yumu via <strong>Global Shortcuts</strong>.
                  Unbind the keys first from the <strong>Media Controller</strong>
                </h5>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Switch
                  id="linux-media-keys"
                  checked={isLinuxMediaKeysEnabled}
                  disabled={linuxMediaKeysPending}
                  onCheckedChange={handleToggleLinuxMediaKeys}
                />
                <Label htmlFor="linux-media-keys">Always capture media keys</Label>
              </div>
              {linuxMediaKeysError && (
                <p className="text-destructive text-xs">{linuxMediaKeysError}</p>
              )}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <div className="flex flex-col">
              <h4 className="flex items-center gap-2 font-medium">
                <SwatchBookIcon className="size-4" />
                Yumu UI
                <Badge variant="secondary">Alpha</Badge>
              </h4>
              <h5 className="text-muted-foreground mt-1 text-xs leading-relaxed">
                {`Try Yumu's own interface in place of the default YouTube Music. Some features are still missing; switch it off any time to go back.`}
              </h5>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <Switch id="yumu-ui" checked={isYumuUIEnabled} onCheckedChange={setCustomUiEnabled} />
              <Label htmlFor="yumu-ui">Enable Yumu UI</Label>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
export default Settings
