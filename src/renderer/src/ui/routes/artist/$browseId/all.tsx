import ArtistCard from "@renderer/components/features/artist/ArtistCard"
import { CARD_LEDGE_TOP, CARD_WIDTH } from "@renderer/components/features/artist/card-geometry"
import BackBadge from "@renderer/components/features/navigation/BackBadge"
import ShelfGrid from "@renderer/components/features/shelf/ShelfGrid"
import { useArtistGrid } from "@renderer/queries/artist"
import { createFileRoute } from "@tanstack/react-router"
import { Disc3Icon } from "lucide-react"

export const Route = createFileRoute("/artist/$browseId/all")({
  // `params` is what tells YouTube Music which list this is (albums or singles).
  validateSearch: (search: Record<string, unknown>): { params: string; title?: string } => ({
    params: typeof search.params === "string" ? search.params : "",
    title: typeof search.title === "string" && search.title ? search.title : undefined
  }),
  component: ArtistAllPage
})

// Every album or single by an artist.
function ArtistAllPage() {
  const { browseId } = Route.useParams()
  const { params, title } = Route.useSearch()
  const { data, error, isPending } = useArtistGrid(browseId, params)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col pb-18.5">
      {isPending && (
        <div className="text-muted-foreground absolute inset-0 z-10 flex items-center justify-center text-sm">
          <Disc3Icon className="text-primary size-10 animate-spin" />
          <span className="sr-only">Loading…</span>
        </div>
      )}
      <div className="flex items-center gap-4 px-4 pt-4 pb-2">
        <BackBadge className="relative z-20 shrink-0" />
        {title && <h1 className="m-0 min-w-0 truncate text-3xl font-black">{title}</h1>}
      </div>
      {error && <p className="text-destructive px-4 text-sm">{error.message}</p>}
      {data && (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pt-2">
          <ShelfGrid itemWidth={CARD_WIDTH} ledgeTop={CARD_LEDGE_TOP}>
            {data.items.map((item, i) => (
              <ArtistCard key={`${i}:${item.title}`} item={item} shelved />
            ))}
          </ShelfGrid>
        </div>
      )}
    </div>
  )
}
