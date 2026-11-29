import { sendYtmCommand } from "@ipc/youtube/commands"
import type { ArtistItem } from "@ipc/youtube/parse-artist"
import CdCase from "@renderer/components/features/browse/CdCase"
import RemoteImage from "@renderer/components/ui/remote-image"
import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"

function ArtistCard({ item, shelved = false }: { item: ArtistItem; shelved?: boolean }) {
  const navigate = useNavigate()

  const open = () => {
    if (item.kind === "unknown") return

    if (item.kind === "video") {
      sendYtmCommand({
        type: "playVideo",
        videoId: item.videoId,
        musicVideoType: item.musicVideoType
      })
    } else if (item.kind === "artist") {
      navigate({ to: "/artist/$browseId", params: { browseId: item.browseId } })
    } else {
      navigate({ to: "/browse/$browseId", params: { browseId: item.browseId } })
    }
  }

  const Wrapper = item.kind === "unknown" ? "div" : "button"
  const isCase = item.kind === "album" || item.kind === "playlist"

  return (
    <li className="w-40 shrink-0">
      <Wrapper
        {...(item.kind === "unknown" ? {} : { type: "button" as const, onClick: open })}
        className={cn(
          "group/card flex w-full flex-col gap-2 rounded p-2 text-left",
          item.kind === "unknown" && "opacity-70"
        )}
      >
        {item.thumbnail &&
          (isCase ? (
            <div className="flex h-36 items-end pb-2">
              <CdCase src={item.thumbnail} />
            </div>
          ) : item.kind === "video" ? (
            <div className="border-primary/60 relative -top-2 aspect-square w-full overflow-hidden rounded-full border-3 shadow-md transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] group-hover/card:-rotate-12 group-focus-visible/card:-rotate-12 motion-reduce:transition-none">
              <div className="bg-background border-primary/60 absolute top-1/2 left-1/2 z-10 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" />
              <RemoteImage src={item.thumbnail} alt="" className="size-full object-cover" />
            </div>
          ) : (
            <RemoteImage
              src={item.thumbnail}
              alt=""
              className={cn(
                "aspect-square w-full object-cover",
                item.kind === "artist"
                  ? "rounded-3xl transition-transform duration-240 ease-[cubic-bezier(0.2,0,0,1)] group-hover/card:-translate-y-1.5 group-focus-visible/card:-translate-y-1.5 motion-reduce:transition-none"
                  : "rounded",
                item.kind === "artist" && shelved && "relative -top-2"
              )}
            />
          ))}
        <div className={cn("min-w-0", shelved && "mt-5 text-center")}>
          <p className="truncate text-sm font-medium">{item.title}</p>
          <p className="text-muted-foreground truncate text-xs">{item.subtitle}</p>
        </div>
      </Wrapper>
    </li>
  )
}

export default ArtistCard
