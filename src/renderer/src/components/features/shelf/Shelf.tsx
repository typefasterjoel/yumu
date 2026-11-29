import { Button } from "@renderer/components/ui/button"
import { cn } from "cn"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

const SCROLL_STEP = 0.8
const FADE = "2rem"

function useScrollEdges() {
  const ref = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ canScroll: false, atStart: true, atEnd: true })

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    const next = {
      canScroll: el.scrollWidth > el.clientWidth + 1,
      atStart: el.scrollLeft <= 1,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    }
    setEdges((prev) =>
      prev.canScroll === next.canScroll &&
      prev.atStart === next.atStart &&
      prev.atEnd === next.atEnd
        ? prev
        : next
    )
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    return () => observer.disconnect()
  }, [update])

  const scrollBy = (direction: -1 | 1) => {
    const el = ref.current
    if (el) el.scrollBy({ left: direction * el.clientWidth * SCROLL_STEP, behavior: "smooth" })
  }

  return { ref, update, scrollBy, ...edges }
}

export function Ledge({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div aria-hidden style={style} className={cn("pointer-events-none relative", className)}>
      <div className="shelf-top mx-0.5 h-3 rounded-t-sm" />
      <div className="shelf-front h-4 rounded-b-md" />
    </div>
  )
}

type ShelfProps = {
  title: string
  action?: ReactNode
  /** How the items are laid out inside the scrolling list, e.g. a flex row or a grid of columns. */
  layoutClassName: string
  layoutStyle?: CSSProperties
  ledgeTop?: string
  ledge?: boolean
  children: ReactNode
}

function Shelf({
  title,
  action,
  layoutClassName,
  layoutStyle,
  ledgeTop,
  ledge = true,
  children
}: ShelfProps) {
  const { ref, update, scrollBy, canScroll, atStart, atEnd } = useScrollEdges()
  const fadeStart = canScroll && !atStart ? FADE : "0px"
  const fadeEnd = canScroll && !atEnd ? FADE : "0px"
  const mask = ledgeTop
    ? `linear-gradient(to right, transparent, #000 ${fadeStart}, #000 calc(100% - ${fadeEnd}), transparent)`
    : undefined

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4 px-2">
        <h2 className="m-0 text-xl font-bold">{title}</h2>
        <div className="flex items-center gap-3">
          {action}
          <div className={cn("flex gap-1", !canScroll && "invisible")}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Scroll left"
              disabled={atStart}
              onClick={() => scrollBy(-1)}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Scroll right"
              disabled={atEnd}
              onClick={() => scrollBy(1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      </div>
      <div className="relative">
        {ledgeTop && <Ledge className="absolute inset-x-0" style={{ top: ledgeTop }} />}
        <ul
          ref={ref}
          onScroll={update}
          style={{ ...layoutStyle, maskImage: mask, WebkitMaskImage: mask }}
          className={cn(
            "relative m-0 list-none overflow-x-auto p-0 pb-2",
            ledgeTop && "mx-3",
            layoutClassName
          )}
        >
          {children}
        </ul>
      </div>
      {ledge && !ledgeTop && <Ledge />}
    </section>
  )
}

export default Shelf
