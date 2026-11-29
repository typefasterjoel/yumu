import { sendYtmCommand } from "@ipc/youtube/commands"
import type { ArtistItem } from "@ipc/youtube/parse-artist"
import CardLabels from "@renderer/components/features/artist/CardLabels"
import CdCase from "@renderer/components/features/browse/CdCase"
import { Button } from "@renderer/components/ui/button"
import { useNavigate } from "@tanstack/react-router"
import { PlayIcon, ShuffleIcon } from "lucide-react"

type Collection = Extract<ArtistItem, { kind: "album" | "playlist" }>

function CollectionActions({ item }: { item: Collection }) {
  const { title, play, shuffle } = item

  return (
    <div className="absolute right-2 bottom-2 flex translate-y-1.5 items-center gap-1.5 opacity-0 transition-all duration-240 ease-[cubic-bezier(0.2,0,0,1)] group-hover/card:pointer-events-auto group-hover/card:translate-y-0 group-hover/card:opacity-100 group-has-[:focus-visible]/card:pointer-events-auto group-has-[:focus-visible]/card:translate-y-0 group-has-[:focus-visible]/card:opacity-100 motion-reduce:transition-none">
      {shuffle && (
        <Button
          variant="secondary"
          size="icon-sm"
          className="rounded-full shadow-md"
          aria-label={`Shuffle ${title}`}
          title="Shuffle"
          onClick={() => sendYtmCommand({ type: "playPlaylist", ...shuffle })}
        >
          <ShuffleIcon />
        </Button>
      )}
      {play && (
        <Button
          size="icon-lg"
          className="hover:bg-primary rounded-full shadow-md hover:brightness-125"
          aria-label={`Play ${title}`}
          title="Play"
          onClick={() => sendYtmCommand({ type: "playPlaylist", ...play })}
        >
          <PlayIcon className="fill-current" />
        </Button>
      )}
    </div>
  )
}

function CollectionCard({ item, shelved }: { item: Collection; shelved: boolean }) {
  const navigate = useNavigate()

  // The actions can't sit inside a button, so opening is a button stretched underneath the card.
  return (
    <li className="w-40 shrink-0">
      <div className="group/card relative flex w-full flex-col gap-2 rounded p-2">
        <button
          type="button"
          aria-label={`Open ${item.title}`}
          onClick={() => navigate({ to: "/browse/$browseId", params: { browseId: item.browseId } })}
          className="absolute inset-0 rounded"
        />
        {item.thumbnail && (
          <div className="pointer-events-none relative flex h-36 items-end pb-2">
            <CdCase src={item.thumbnail}>
              <CollectionActions item={item} />
            </CdCase>
          </div>
        )}
        <div className="pointer-events-none relative">
          <CardLabels item={item} shelved={shelved} />
        </div>
      </div>
    </li>
  )
}

export default CollectionCard
