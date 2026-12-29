import { MEDIA_NEXT_TRACK, MEDIA_PLAY_PAUSE, MEDIA_PREVIOUS_TRACK } from "@ipc/types"
import type { Message, MessageBus, Variant } from "dbus-next"
import crypto from "node:crypto"

const DESKTOP_APP_ID = "com.yumu.app"
const DBUS_SERVICE = "org.freedesktop.DBus"
const DBUS_PATH = "/org/freedesktop/DBus"
const PORTAL_SERVICE = "org.freedesktop.portal.Desktop"
const PORTAL_PATH = "/org/freedesktop/portal/desktop"
const GLOBAL_SHORTCUTS_IFACE = "org.freedesktop.portal.GlobalShortcuts"
const REQUEST_IFACE = "org.freedesktop.portal.Request"
const SESSION_IFACE = "org.freedesktop.portal.Session"
const REGISTRY_IFACE = "org.freedesktop.host.portal.Registry"
const SESSION_HANDLE_TOKEN = "com_yumu_app_global_shortcuts"

const PORTAL_SHORTCUTS = [
  {
    id: "play-pause",
    description: "Play/Pause",
    preferredTrigger: "XF86AudioPlay",
    event: MEDIA_PLAY_PAUSE
  },
  {
    id: "next-track",
    description: "Next Track",
    preferredTrigger: "XF86AudioNext",
    event: MEDIA_NEXT_TRACK
  },
  {
    id: "previous-track",
    description: "Previous Track",
    preferredTrigger: "XF86AudioPrev",
    event: MEDIA_PREVIOUS_TRACK
  }
] as const

const SHORTCUT_EVENTS = new Map<string, string>(
  PORTAL_SHORTCUTS.map((shortcut) => [shortcut.id, shortcut.event])
)

type ConnectedBus = MessageBus & { name?: string | null }

interface PortalSession {
  bus: ConnectedBus
  sessionHandle: string
  onMessage: (msg: Message) => void
}

export interface LinuxPortalRegistrationResult {
  success: boolean
  canceled?: boolean
  error?: string
}

let activeSession: PortalSession | null = null
let pendingRegistration: Promise<LinuxPortalRegistrationResult> | null = null
let registrationGeneration = 0

function makeToken(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`
}

function resolveSessionBusAddress(): string | undefined {
  const raw =
    process.env.DBUS_SESSION_BUS_ADDRESS ??
    (process.env.XDG_RUNTIME_DIR ? `unix:path=${process.env.XDG_RUNTIME_DIR}/bus` : undefined)
  if (!raw) return undefined
  return raw
    .split(";")
    .map((entry) =>
      entry.toLowerCase().startsWith("unix:")
        ? entry.replace(/(^unix:|,)path=/i, "$1socket=")
        : entry
    )
    .join(";")
}

async function waitForBusConnection(bus: ConnectedBus): Promise<string> {
  if (bus.name) return bus.name

  await new Promise<void>((resolve, reject) => {
    const onConnect = () => {
      bus.off("error", onError)
      resolve()
    }
    const onError = (error: unknown) => {
      bus.off("connect", onConnect)
      reject(error)
    }
    bus.once("connect", onConnect)
    bus.once("error", onError)
  })

  if (!bus.name) {
    throw new Error("D-Bus session connected without a unique name")
  }

  return bus.name
}

async function addMatch(bus: MessageBus, MessageCtor: typeof Message, rule: string): Promise<void> {
  await bus.call(
    new MessageCtor({
      destination: DBUS_SERVICE,
      path: DBUS_PATH,
      interface: DBUS_SERVICE,
      member: "AddMatch",
      signature: "s",
      body: [rule]
    })
  )
}

async function removeMatch(
  bus: MessageBus,
  MessageCtor: typeof Message,
  rule: string
): Promise<void> {
  try {
    await bus.call(
      new MessageCtor({
        destination: DBUS_SERVICE,
        path: DBUS_PATH,
        interface: DBUS_SERVICE,
        member: "RemoveMatch",
        signature: "s",
        body: [rule]
      })
    )
  } catch {
    return
  }
}

async function registerHostAppId(bus: MessageBus, MessageCtor: typeof Message): Promise<void> {
  try {
    await bus.call(
      new MessageCtor({
        destination: PORTAL_SERVICE,
        path: PORTAL_PATH,
        interface: REGISTRY_IFACE,
        member: "Register",
        signature: "sa{sv}",
        body: [DESKTOP_APP_ID, {}]
      })
    )
  } catch {
    return
  }
}

async function awaitPortalRequest(
  bus: MessageBus,
  MessageCtor: typeof Message,
  signalType: number,
  senderToken: string,
  handleToken: string,
  sendCall: () => Promise<Message | null>,
  timeoutMs?: number
): Promise<{ response: number; results: Record<string, Variant> }> {
  const expectedPath = `${PORTAL_PATH}/request/${senderToken}/${handleToken}`
  const matchRule = `type='signal',sender='${PORTAL_SERVICE}',interface='${REQUEST_IFACE}',member='Response',path='${expectedPath}'`

  await addMatch(bus, MessageCtor, matchRule)

  let responseResolve!: (value: { response: number; results: Record<string, Variant> }) => void
  let responseReject!: (reason?: unknown) => void

  const responsePromise = new Promise<{ response: number; results: Record<string, Variant> }>(
    (resolve, reject) => {
      responseResolve = resolve
      responseReject = reject
    }
  )

  let timer: ReturnType<typeof setTimeout> | undefined
  if (timeoutMs) {
    timer = setTimeout(() => {
      responseReject(new Error("Timed out waiting for xdg-desktop-portal response"))
    }, timeoutMs)
  }

  let actualPath = expectedPath

  const onMessage = (msg: Message) => {
    if (
      msg.type === signalType &&
      msg.interface === REQUEST_IFACE &&
      msg.member === "Response" &&
      (msg.path === actualPath || msg.path === expectedPath)
    ) {
      const [response, results] = msg.body as [number, Record<string, Variant>]
      responseResolve({ response, results: results ?? {} })
    }
  }

  const onError = (error: unknown) => {
    responseReject(error)
  }

  bus.on("message", onMessage)
  bus.once("error", onError)

  try {
    const reply = await sendCall()
    const returnedPath = reply?.body?.[0]
    if (typeof returnedPath === "string" && returnedPath !== expectedPath) {
      actualPath = returnedPath
      const actualRule = `type='signal',sender='${PORTAL_SERVICE}',interface='${REQUEST_IFACE}',member='Response',path='${actualPath}'`
      await addMatch(bus, MessageCtor, actualRule)
    }
    return await responsePromise
  } finally {
    if (timer) clearTimeout(timer)
    bus.off("message", onMessage)
    bus.off("error", onError)
    await removeMatch(bus, MessageCtor, matchRule)
  }
}

export function isLinuxPortalShortcutsActive(): boolean {
  return activeSession !== null
}

function disconnectBus(bus: MessageBus): void {
  try {
    bus.disconnect()
  } catch {
    return
  }
}

export async function unregisterLinuxPortalShortcuts(): Promise<void> {
  registrationGeneration++
  pendingRegistration = null
  const session = activeSession
  activeSession = null
  if (!session) return

  session.bus.off("message", session.onMessage)
  const { Message: MessageCtor } = await import("dbus-next")
  await session.bus
    .call(
      new MessageCtor({
        destination: PORTAL_SERVICE,
        path: session.sessionHandle,
        interface: SESSION_IFACE,
        member: "Close"
      })
    )
    .catch(() => undefined)

  disconnectBus(session.bus)
}

export function registerLinuxPortalShortcuts(
  onMediaEvent: (event: string) => void
): Promise<LinuxPortalRegistrationResult> {
  if (activeSession) {
    return Promise.resolve({ success: true })
  }
  if (pendingRegistration) {
    return pendingRegistration
  }

  const generation = ++registrationGeneration
  const registration = runPortalRegistration(onMediaEvent, generation).finally(() => {
    if (pendingRegistration === registration) {
      pendingRegistration = null
    }
  })
  pendingRegistration = registration
  return registration
}

async function runPortalRegistration(
  onMediaEvent: (event: string) => void,
  generation: number
): Promise<LinuxPortalRegistrationResult> {
  let bus: ConnectedBus | null = null

  try {
    const {
      sessionBus,
      Message: MessageCtor,
      MessageType,
      Variant: VariantCtor
    } = await import("dbus-next")

    const busAddress = resolveSessionBusAddress()
    bus = sessionBus(busAddress ? { busAddress } : undefined) as ConnectedBus
    const uniqueName = await waitForBusConnection(bus)
    const senderToken = uniqueName.slice(1).replace(/\./g, "_")

    await registerHostAppId(bus, MessageCtor)

    const createToken = makeToken("yumu_create")

    const createReply = await awaitPortalRequest(
      bus,
      MessageCtor,
      MessageType.SIGNAL,
      senderToken,
      createToken,
      () =>
        bus!.call(
          new MessageCtor({
            destination: PORTAL_SERVICE,
            path: PORTAL_PATH,
            interface: GLOBAL_SHORTCUTS_IFACE,
            member: "CreateSession",
            signature: "a{sv}",
            body: [
              {
                handle_token: new VariantCtor("s", createToken),
                session_handle_token: new VariantCtor("s", SESSION_HANDLE_TOKEN)
              }
            ]
          })
        ),
      10_000
    )

    if (createReply.response !== 0) {
      throw new Error(`GlobalShortcuts.CreateSession failed (code ${createReply.response})`)
    }

    const handleVariant = createReply.results.session_handle
    const currentSessionHandle =
      typeof handleVariant?.value === "string"
        ? handleVariant.value
        : `${PORTAL_PATH}/session/${senderToken}/${SESSION_HANDLE_TOKEN}`

    if (generation !== registrationGeneration) {
      disconnectBus(bus)
      return { success: false, canceled: true }
    }

    const activatedRule = `type='signal',sender='${PORTAL_SERVICE}',interface='${GLOBAL_SHORTCUTS_IFACE}',member='Activated',path='${PORTAL_PATH}'`
    await addMatch(bus, MessageCtor, activatedRule)
    const onMessage = (msg: Message) => {
      if (
        msg.type !== MessageType.SIGNAL ||
        msg.interface !== GLOBAL_SHORTCUTS_IFACE ||
        msg.member !== "Activated"
      ) {
        return
      }
      const [signalSessionHandle, shortcutId] = msg.body as [string, string]
      if (signalSessionHandle !== currentSessionHandle) return
      const event = SHORTCUT_EVENTS.get(shortcutId)
      if (event) onMediaEvent(event)
    }

    bus.on("message", onMessage)
    bus.on("error", (error) => {
      console.error("D-Bus GlobalShortcuts session error:", error)
      if (activeSession?.sessionHandle === currentSessionHandle) {
        activeSession = null
      }
    })

    const bindToken = makeToken("yumu_bind")
    const bindReply = await awaitPortalRequest(
      bus,
      MessageCtor,
      MessageType.SIGNAL,
      senderToken,
      bindToken,
      () =>
        bus!.call(
          new MessageCtor({
            destination: PORTAL_SERVICE,
            path: PORTAL_PATH,
            interface: GLOBAL_SHORTCUTS_IFACE,
            member: "BindShortcuts",
            signature: "oa(sa{sv})sa{sv}",
            body: [
              currentSessionHandle,
              PORTAL_SHORTCUTS.map(({ id, description, preferredTrigger }) => [
                id,
                {
                  description: new VariantCtor("s", description),
                  preferred_trigger: new VariantCtor("s", preferredTrigger)
                }
              ]),
              "",
              {
                handle_token: new VariantCtor("s", bindToken)
              }
            ]
          })
        )
    )

    if (generation !== registrationGeneration) {
      bus.off("message", onMessage)
      bus.disconnect()
      return { success: false, canceled: true }
    }

    if (bindReply.response === 1) {
      bus.off("message", onMessage)
      bus.disconnect()
      return { success: false, canceled: true }
    }

    if (bindReply.response !== 0) {
      throw new Error(`GlobalShortcuts.BindShortcuts failed (code ${bindReply.response})`)
    }

    activeSession = {
      bus,
      sessionHandle: currentSessionHandle,
      onMessage
    }

    console.log("Linux GlobalShortcuts portal session bound")
    return { success: true }
  } catch (error) {
    if (bus) disconnectBus(bus)
    const message = error instanceof Error ? error.message : String(error)
    console.error("Failed to register Linux GlobalShortcuts portal:", message)
    return { success: false, error: message }
  }
}
