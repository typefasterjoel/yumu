import type { ArtistItem } from "@ipc/youtube/parse-artist"
import { cn } from "cn"

function CardLabels({ item, shelved }: { item: ArtistItem; shelved: boolean }) {
  return (
    <div className={cn("min-w-0", shelved && "mt-5 text-center")}>
      <p className="truncate text-sm font-medium">{item.title}</p>
      <p className="text-muted-foreground truncate text-xs">{item.subtitle}</p>
    </div>
  )
}

export default CardLabels
