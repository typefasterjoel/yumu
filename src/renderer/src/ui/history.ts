import { createMemoryHistory, type HistoryLocation } from "@tanstack/react-router"

// Memory history: the app is loaded from file:// in production and has no address bar, so the
// URL is only an internal way to describe where the user is. It resets on every launch.
export const history = createMemoryHistory({ initialEntries: ["/"] })

// The history doesn't expose its earlier entries, so they are noted as they are visited.
const visited: HistoryLocation[] = []

const record = () => {
  visited[history.location.state.__TSR_index] = history.location
}

record()
history.subscribe(record)

export const previousLocation = (): HistoryLocation | undefined =>
  visited[history.location.state.__TSR_index - 1]
