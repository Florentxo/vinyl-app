import { useCallback, useRef, useState } from "react"
import { Pencil } from "lucide-react"

import TracklistSection from "./TracklistSection"
import { getDisplayCover } from "../utils/photos"
import type { VinylRecord } from "../types/record"
import { colors } from "../../../theme"
import { paddingAboveSafeArea } from "../../../shared/layoutMetrics"
import { closeButtonStyle } from "./viewStyles"

interface MobileDetailsSheetProps {
  record: VinylRecord
  onClose: () => void
  onEditCover: (record: VinylRecord) => void
  onDelete: (record: VinylRecord) => void
}

export default function MobileDetailsSheet({ record, onClose, onEditCover, onDelete }: MobileDetailsSheetProps) {
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const touchStartY = useRef<number | null>(null)
  const [genre, setGenre] = useState("")
  const [style, setStyle] = useState("")
  const updateGenreStyle = useCallback((g: string, s: string) => { setGenre(g); setStyle(s) }, [])
  const cover = getDisplayCover(record)

  function endDrag() {
    touchStartY.current = null
    setDragging(false)
    setDragY(0)
  }

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div
        className="details-sheet"
        style={{
          ...sheetStyle,
          maxHeight: "calc(85vh - 65px)",
          overflowY: "auto" as const,
          transform: `translateY(${dragY}px)`,
          transition: dragging ? "none" : "transform 0.2s ease",
        }}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={(event) => {
          // Only start a drag when the content is scrolled to the top
          touchStartY.current = event.currentTarget.scrollTop <= 0 ? event.touches[0].clientY : null
        }}
        onTouchMove={(event) => {
          if (touchStartY.current === null) return
          const delta = event.touches[0].clientY - touchStartY.current
          if (delta > 0) {
            setDragging(true)
            setDragY(delta)
          } else if (dragY !== 0) {
            setDragY(0)
          }
        }}
        onTouchEnd={() => {
          const shouldClose = dragY > 100
          endDrag()
          if (shouldClose) onClose()
        }}
        onTouchCancel={endDrag}
      >
        <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
          <div style={{ position: "relative", width: "88px", height: "88px", flexShrink: 0, borderRadius: "8px", overflow: "hidden", background: colors.card, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {cover
              ? <img src={cover} alt={record.album} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : <span style={{ fontSize: "28px" }}>🎵</span>}
            <button
              type="button"
              onClick={() => onEditCover(record)}
              aria-label="Edit cover"
              style={{ position: "absolute", right: "4px", bottom: "4px", width: "34px", height: "34px", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.6)", color: "#fff", border: "none", borderRadius: "50%", cursor: "pointer", padding: 0 }}
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h2 style={{ color: colors.textPrimary, margin: 0, fontSize: "18px" }}>{record.artist}</h2>
              <button onClick={onClose} style={closeButtonStyle}>✕</button>
            </div>
            <p style={{ color: colors.textSecondary, margin: "4px 0 0 0", fontSize: "15px" }}>{record.album}</p>
            {record.year && (
              <p style={{ color: colors.textTertiary, margin: "2px 0 0 0", fontSize: "13px" }}>{record.year}</p>
            )}
          </div>
        </div>

        {(genre || style) && (
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {genre && <span style={{ ...tagStyle, color: colors.textMuted }}>{genre}</span>}
            {style && <span style={{ ...tagStyle, color: colors.accent }}>{style}</span>}
          </div>
        )}

        <TracklistSection
          artist={record.artist}
          album={record.album}
          recordId={record.id}
          discogsReleaseId={record.discogs_release_id}
          onGenreStyle={updateGenreStyle}
        />

        <button onClick={() => onDelete(record)} style={deleteButtonStyle}>
          Delete vinyl
        </button>
      </div>
    </div>
  )
}

const overlayStyle = {
  position: "fixed" as const,
  inset: 0,
  background: "rgba(58,46,34,0.4)",
  zIndex: 150,
  display: "flex",
  alignItems: "flex-end" as const,
}

const sheetStyle = {
  background: colors.bgSecondary,
  borderRadius: "20px 20px 0 0",
  padding: "24px",
  paddingBottom: paddingAboveSafeArea(24),
  width: "100%",
  display: "flex",
  flexDirection: "column" as const,
  gap: "12px",
}

const tagStyle = {
  background: colors.card,
  borderRadius: "20px",
  padding: "4px 12px",
  fontSize: "12px",
}

const deleteButtonStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: "10px",
  border: "none",
  background: colors.card,
  color: colors.danger,
  fontSize: "14px",
  cursor: "pointer",
  marginTop: "4px",
}
