import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react"

const WIDTH_KEY = "vinyl-details-width"
const MIN_WIDTH = 260
const MAX_WIDTH = 560
const KEY_STEP = 16

const clamp = (value: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))

function readSavedWidth(): number | null {
  try {
    const value = Number(localStorage.getItem(WIDTH_KEY))
    return Number.isFinite(value) && value > 0 ? clamp(value) : null
  } catch {
    return null
  }
}

function saveWidth(width: number | null) {
  try {
    if (width === null) localStorage.removeItem(WIDTH_KEY)
    else localStorage.setItem(WIDTH_KEY, String(width))
  } catch { /* storage unavailable */ }
}

// Width of a right-docked panel, resized by dragging (or arrow keys on) a handle on its left edge.
export function useResizablePanelWidth(defaultWidth: number) {
  const [savedWidth, setSavedWidth] = useState<number | null>(readSavedWidth)
  const [dragWidth, setDragWidth] = useState<number | null>(null)
  const drag = useRef<{ startX: number; startWidth: number; width: number } | null>(null)

  const width = clamp(dragWidth ?? savedWidth ?? defaultWidth)

  function commit(next: number | null) {
    setSavedWidth(next)
    saveWidth(next)
  }

  const handleProps = {
    role: "separator",
    "aria-orientation": "vertical" as const,
    "aria-label": "Resize details panel",
    "aria-valuemin": MIN_WIDTH,
    "aria-valuemax": MAX_WIDTH,
    "aria-valuenow": width,
    tabIndex: 0,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { startX: event.clientX, startWidth: width, width }
      setDragWidth(width)
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (!drag.current) return
      drag.current.width = clamp(drag.current.startWidth + drag.current.startX - event.clientX)
      setDragWidth(drag.current.width)
    },
    onPointerUp: () => {
      if (!drag.current) return
      const finalWidth = drag.current.width
      drag.current = null
      setDragWidth(null)
      commit(finalWidth)
    },
    onPointerCancel: () => {
      drag.current = null
      setDragWidth(null)
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      // The panel grows towards the left, so ArrowLeft widens it.
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
      event.preventDefault()
      commit(clamp(width + (event.key === "ArrowLeft" ? KEY_STEP : -KEY_STEP)))
    },
    onDoubleClick: () => commit(null),
  }

  return { width, dragging: dragWidth !== null, handleProps }
}
