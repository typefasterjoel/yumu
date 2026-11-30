import type { ArtistPage } from "@ipc/youtube/parse-artist"
import type { BrowsePage } from "@ipc/youtube/parse-browse"
import { Button } from "@renderer/components/ui/button"
import { previousLocation } from "@renderer/ui/history"
import { useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query"
import { defaultParseSearch, useRouter, useRouterState } from "@tanstack/react-router"
import { cn } from "cn"
import { ArrowLeftIcon } from "lucide-react"

// Names come from the data already fetched for the page being returned to.
function previousPageName(queryClient: QueryClient): string | undefined {
  const location = previousLocation()
  if (!location) return undefined

  const [page, browseId, sub] = location.pathname.split("/").filter(Boolean)

  if (page === "home") return "Home"
  if (page === "library") return "Library"
  if (page === "browse") {
    return queryClient.getQueryData<InfiniteData<Partial<BrowsePage>>>(["browse", browseId])
      ?.pages[0]?.header?.title
  }
  if (page === "artist" && sub === "all") {
    const { title } = defaultParseSearch(location.search) as { title?: string }
    return title
  }
  if (page === "artist") {
    return queryClient.getQueryData<ArtistPage>(["artist", browseId])?.header.name
  }
  return undefined
}

function BackBadge({ className }: { className?: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  // Moving between two pages of the same kind keeps this mounted, so follow the history position.
  useRouterState({ select: (s) => s.location.state.__TSR_index })
  const name = previousPageName(queryClient)

  return (
    <Button
      variant="secondary"
      size="sm"
      className={cn("max-w-56 rounded-full pr-3.5 shadow-lg", className)}
      aria-label={name ? `Back to ${name}` : "Back"}
      onClick={() => router.history.back()}
    >
      <ArrowLeftIcon />
      <span className="truncate">{name ?? "Back"}</span>
    </Button>
  )
}

export default BackBadge
