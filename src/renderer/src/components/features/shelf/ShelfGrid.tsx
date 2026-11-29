import { Ledge } from "@renderer/components/features/shelf/Shelf"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

const GAP = 8
const ROW_INSET = 12

function useColumns(itemWidth: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const width = el.clientWidth - ROW_INSET * 2
      setColumns(Math.max(1, Math.floor((width + GAP) / (itemWidth + GAP))))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [itemWidth])

  return { ref, columns }
}

type ShelfGridProps = {
  itemWidth: number
  ledgeTop: string
  children: ReactNode[]
}

function ShelfGrid({ itemWidth, ledgeTop, children }: ShelfGridProps) {
  const { ref, columns } = useColumns(itemWidth)
  const rowCount = columns > 0 ? Math.ceil(children.length / columns) : 0
  const rows = Array.from({ length: rowCount }, (_, row) =>
    children.slice(row * columns, (row + 1) * columns)
  )

  return (
    <div ref={ref} className="flex flex-col gap-4">
      {rows.map((row, i) => (
        <div key={i} className="relative">
          <Ledge className="absolute inset-x-0" style={{ top: ledgeTop }} />
          <ul
            className="relative mx-3 my-0 grid list-none justify-items-center gap-2 p-0 pt-2"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {row}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default ShelfGrid
