import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import type { VinylRecord } from "../types/record"
import RecordActionsMenu from "./RecordActionsMenu"
import { useLongPress } from "../hooks/useLongPress"
import { getDisplayCover } from "../utils/photos"
import { colors } from "../../../theme"

interface ArtistGridTileProps {
  artist: string
  // Albums of the artist, in the order they are cycled through.
  items: VinylRecord[]
  selectedId?: string
  onSelect: (record: VinylRecord) => void
  // Opens the artist's page with all the albums.
  onOpen: () => void
  // Actions of the long-press menu, applied to the album in front.
  onToggleFlag: (record: VinylRecord) => unknown
  onEdit: (record: VinylRecord) => unknown
  onDelete: (record: VinylRecord) => unknown
}

const SWIPE_DISTANCE = 30
const WHEEL_DISTANCE = 40
const WHEEL_LOCK_MS = 280

// Positions of the pile, front first: offset covers peek out towards the top right.
const layerInsets = [
  { top: "16px", left: "0", right: "16px", bottom: "0" },
  { top: "8px", left: "8px", right: "8px", bottom: "8px" },
  { top: "0", left: "16px", right: "0", bottom: "16px" },
]

const arrowStyle = {
  position: "absolute" as const,
  top: "50%",
  width: "28px",
  height: "28px",
  marginTop: "-14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  border: "none",
  borderRadius: "50%",
  background: "rgba(0,0,0,0.55)",
  color: "#fff",
  cursor: "pointer",
  zIndex: 2,
}

// Same size as a record card: a pile of the artist's covers that cycles through the albums when swiped,
// scrolled sideways or stepped with the arrows. The cover selects the album in front; the artist name opens the artist's page.
export default function ArtistGridTile({ artist, items, selectedId, onSelect, onOpen, onToggleFlag, onEdit, onDelete }: ArtistGridTileProps) {
  const count = items.length
  const [index, setIndex] = useState(0)
  const [showArrows, setShowArrows] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pressHandlers, consumeLongPress } = useLongPress(() => setMenuOpen(true))
  const coverRef = useRef<HTMLButtonElement>(null)
  const swipeStart = useRef<number | null>(null)
  const swiped = useRef(false)

  const active = ((index % count) + count) % count
  const current = items[active]
  const pileSize = Math.min(3, count)
  const pile = Array.from({ length: pileSize }, (_, offset) => items[(active + offset) % count])

  function step(direction: 1 | -1) {
    setIndex((value) => value + direction)
  }

  // Sideways scrolling (trackpad, shift + wheel) cycles; vertical scrolling stays with the page.
  useEffect(() => {
    const cover = coverRef.current
    if (!cover) return
    let travelled = 0
    let locked = false
    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      if (locked) return
      travelled += event.deltaX
      if (Math.abs(travelled) < WHEEL_DISTANCE) return
      setIndex((value) => value + (travelled > 0 ? 1 : -1))
      travelled = 0
      locked = true
      window.setTimeout(() => { locked = false }, WHEEL_LOCK_MS)
    }
    cover.addEventListener("wheel", onWheel, { passive: false })
    return () => cover.removeEventListener("wheel", onWheel)
  }, [])

  function onPointerDown(event: PointerEvent) {
    pressHandlers.onPointerDown()
    swipeStart.current = event.clientX
    swiped.current = false
    // Keeps the gesture on the cover when a mouse drag ends over an arrow or a neighbour.
    try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* the pointer is no longer active */ }
  }

  function onPointerUp(event: PointerEvent) {
    pressHandlers.onPointerUp()
    if (swipeStart.current === null) return
    const distance = event.clientX - swipeStart.current
    swipeStart.current = null
    if (Math.abs(distance) < SWIPE_DISTANCE) return
    swiped.current = true
    step(distance < 0 ? 1 : -1)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    step(event.key === "ArrowRight" ? 1 : -1)
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
      <div
        style={{ position: "relative" }}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setShowArrows(true) }}
        onPointerLeave={() => setShowArrows(false)}
        onFocus={() => setShowArrows(true)}
        onBlur={() => setShowArrows(false)}
      >
        <button
          ref={coverRef}
          type="button"
          data-artist-tile={artist}
          aria-label={`${artist} ${current.album}`}
          onClick={(event) => {
            event.stopPropagation()
            if (consumeLongPress()) return
            if (swiped.current) { swiped.current = false; return }
            onSelect(current)
          }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerMove={pressHandlers.onPointerMove}
          onPointerLeave={pressHandlers.onPointerLeave}
          onContextMenu={pressHandlers.onContextMenu}
          onPointerCancel={() => { swipeStart.current = null; pressHandlers.onPointerCancel() }}
          onKeyDown={onKeyDown}
          style={{
            position: "relative",
            display: "block",
            width: "100%",
            aspectRatio: "1",
            padding: 0,
            border: `2px solid ${current.id === selectedId ? colors.accent : "transparent"}`,
            borderRadius: "10px",
            background: "transparent",
            cursor: "pointer",
            touchAction: "pan-y",
            userSelect: "none",
            WebkitTouchCallout: "none",
          }}
        >
          {/* Back covers are drawn first so the front one ends up on top. */}
          {[...pile].reverse().map((item, reversedIndex) => {
            const position = pile.length - 1 - reversedIndex
            // With two albums the pile uses the front and back positions only.
            const insets = pile.length === 2 && position === 1 ? layerInsets[2] : layerInsets[position]
            const cover = getDisplayCover(item)
            return (
              <span
                key={position === 0 ? `front-${item.id}` : item.id}
                aria-hidden="true"
                className={position === 0 ? "pile-front" : undefined}
                style={{
                  position: "absolute",
                  ...insets,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  boxSizing: "border-box",
                  borderRadius: "8px",
                  border: `1px solid ${colors.borderStrong}`,
                  background: colors.cover,
                  boxShadow: position === 0 ? "0 2px 8px rgba(58,46,34,0.25)" : "none",
                }}
              >
                {cover
                  ? <img src={cover} alt="" loading="lazy" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", pointerEvents: "none" }} />
                  : <span style={{ fontSize: "28px", color: colors.textTertiary }}>♪</span>}
              </span>
            )
          })}
          <span
            aria-hidden="true"
            style={{ position: "absolute", right: "22px", bottom: "6px", padding: "2px 8px", borderRadius: "999px", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: "12px" }}
          >
            {active + 1}/{count}
          </span>
        </button>
        {showArrows && !menuOpen && (
          <>
            <button type="button" aria-label={`Previous album by ${artist}`} onClick={(event) => { event.stopPropagation(); step(-1) }} style={{ ...arrowStyle, left: "6px" }}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-label={`Next album by ${artist}`} onClick={(event) => { event.stopPropagation(); step(1) }} style={{ ...arrowStyle, right: "22px" }}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </>
        )}
        {menuOpen && (
          <RecordActionsMenu item={current} onToggleFlag={onToggleFlag} onEdit={onEdit} onDelete={onDelete} onClose={() => setMenuOpen(false)} />
        )}
      </div>
      <div style={{ minWidth: 0 }}>
        <button
          type="button"
          aria-label={`Open ${artist}, ${count} albums`}
          onClick={(event) => { event.stopPropagation(); onOpen() }}
          style={{ display: "flex", alignItems: "center", gap: "2px", maxWidth: "100%", padding: 0, border: "none", background: "transparent", color: colors.textPrimary, fontSize: "14px", fontWeight: "bold", cursor: "pointer", textAlign: "left" }}
        >
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{artist}</span>
          <ChevronRight size={14} aria-hidden="true" style={{ flexShrink: 0, color: colors.textSecondary }} />
        </button>
        <div aria-live="polite" style={{ color: colors.textSecondary, fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {[current.album, current.year].filter(Boolean).join(" · ")}
        </div>
      </div>
    </div>
  )
}
