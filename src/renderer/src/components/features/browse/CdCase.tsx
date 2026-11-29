import RemoteImage from "@renderer/components/ui/remote-image"
import type { ReactNode } from "react"

const SPINE =
  "bg-zinc-500/40 bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/0.5)_0_1px,rgb(0_0_0/0.25)_1px_3px)]"

const GLARE =
  "bg-[linear-gradient(225deg,rgb(255_255_255/0.4)_0%,rgb(255_255_255/0.12)_26%,transparent_46%)]"

const DISC = "bg-[conic-gradient(from_30deg,#d4d4d8,#fafafa,#a1a1aa,#f4f4f5,#d4d4d8)]"

const EASE = "ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"

function CdCase({ src, children }: { src: string; children?: ReactNode }) {
  return (
    <div
      className={`relative size-36 shrink-0 origin-bottom-left transition-transform duration-240 ${EASE} group-hover/card:-translate-y-1.5 group-hover/card:-rotate-1 group-has-[:focus-visible]/card:-translate-y-1.5 group-has-[:focus-visible]/card:-rotate-1`}
    >
      <div
        aria-hidden
        className={`absolute top-[3%] left-[3%] aspect-square h-[94%] rounded-full border border-black/20 shadow-sm transition-transform duration-300 ${EASE} group-hover/card:translate-x-[18px] group-hover/card:rotate-[14deg] group-has-[:focus-visible]/card:translate-x-[18px] group-has-[:focus-visible]/card:rotate-[14deg] ${DISC}`}
      >
        <div className="bg-background absolute top-1/2 left-1/2 size-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/20" />
      </div>
      <div className="bg-background relative z-10 flex size-full rounded-lg shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25),0_6px_10px_-3px_rgb(0_0_0/0.35)] ring-1 ring-black/25">
        <div aria-hidden className={`my-[4%] ml-[3%] w-[7%] shrink-0 rounded-xs ${SPINE}`} />
        <div className="m-1 ml-[3%] min-w-0 flex-1 overflow-hidden rounded">
          <RemoteImage src={src} alt="" className="size-full object-cover" />
        </div>
        <div aria-hidden className={`pointer-events-none absolute inset-0 rounded-lg ${GLARE}`} />
        {children}
      </div>
    </div>
  )
}

export default CdCase
