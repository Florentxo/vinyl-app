import { useState } from "react"
import { ChevronRight } from "lucide-react"

import type { VinylRecord } from "../types/record"
import { getDisplayCover } from "../utils/photos"
import { yearRange } from "../utils/recordGroups"
import {
  COMPACT_COLUMNS,
  COMPACT_COLUMNS_NARROW,
  COMPACT_ROW_PADDING_Y,
  LIST_COLUMN_GAP,
  LIST_COLUMNS,
  LIST_COVER_SIZE,
  LIST_ROW_PADDING_LEFT,
  LIST_ROW_PADDING_RIGHT,
} from "../utils/listLayout"
import { colors } from "../../../theme"

interface ArtistGroupRowProps {
  artist: string
  items: VinylRecord[]
  expanded: boolean
  onToggle: () => void
  // Id of the element holding the albums, for aria-controls.
  panelId: string
  compact: boolean
  showColumns: boolean
}

// One line for an artist with several albums; opening it reveals the albums.
export default function ArtistGroupRow({ artist, items, expanded, onToggle, panelId, compact, showColumns }: ArtistGroupRowProps) {
  const [hovered, setHovered] = useState(false)
  const cover = getDisplayCover(items[0])
  const count = `${items.length} albums`
  const years = yearRange(items)
  const columns = compact
    ? (showColumns ? COMPACT_COLUMNS : COMPACT_COLUMNS_NARROW)
    : (showColumns ? LIST_COLUMNS : `${LIST_COVER_SIZE}px minmax(0, 1fr)`)
  const padY = compact ? COMPACT_ROW_PADDING_Y : 10
  const ellipsis = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const
  // Without a year column (phones) the years join the album count.
  const summary = showColumns || !years ? count : `${count} • ${years}`

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true) }}
      onPointerLeave={() => setHovered(false)}
      style={{
        position: "relative",
        width: "100%",
        boxSizing: "border-box",
        flexShrink: 0,
        borderRadius: "10px",
        background: hovered ? colors.card : "transparent",
        boxShadow: `inset 0 -1px 0 ${colors.border}`,
      }}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-label={`${artist}, ${count}`}
        onClick={onToggle}
        style={{
          display: "grid",
          gridTemplateColumns: columns,
          columnGap: `${LIST_COLUMN_GAP}px`,
          alignItems: "center",
          width: "100%",
          boxSizing: "border-box",
          padding: `${padY}px ${LIST_ROW_PADDING_RIGHT}px ${padY}px ${LIST_ROW_PADDING_LEFT}px`,
          border: "none",
          background: "transparent",
          textAlign: "left",
          color: colors.textPrimary,
          cursor: "pointer",
        }}
      >
        {compact ? (
          <>
            <span style={{ ...ellipsis, fontSize: "14px", fontWeight: "bold" }}>{artist}</span>
            <span style={{ ...ellipsis, color: colors.textSecondary, fontSize: "13px" }}>{summary}</span>
          </>
        ) : (
          <>
            <span style={{ width: `${LIST_COVER_SIZE}px`, height: `${LIST_COVER_SIZE}px`, borderRadius: "8px", background: colors.cover, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {cover
                ? <img src={cover} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <span aria-hidden="true" style={{ fontSize: "20px" }}>♪</span>}
            </span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: "16px", fontWeight: "bold", ...ellipsis }}>{artist}</span>
              <span style={{ display: "block", color: colors.textSecondary, fontSize: "13px", marginTop: "3px", ...ellipsis }}>{summary}</span>
            </span>
          </>
        )}
        {showColumns && (
          <>
            <span style={{ color: colors.textSecondary, fontSize: "14px", whiteSpace: "nowrap" }}>{years}</span>
            <span aria-hidden="true" />
          </>
        )}
      </button>
      <ChevronRight
        aria-hidden="true"
        size={18}
        style={{
          position: "absolute",
          right: "13px",
          top: "50%",
          marginTop: "-9px",
          color: colors.textSecondary,
          pointerEvents: "none",
          transform: expanded ? "rotate(90deg)" : "none",
          transition: "transform 0.15s",
        }}
      />
    </div>
  )
}
