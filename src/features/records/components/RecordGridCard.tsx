import { useState } from "react"
import { Plus, Star } from "lucide-react"
import type { VinylRecord } from "../types/record"
import RecordActionsMenu from "./RecordActionsMenu"
import { useLongPress } from "../hooks/useLongPress"
import { getDisplayCover } from "../utils/photos"
import { colors } from "../../../theme"

interface RecordGridCardProps {
  item: VinylRecord
  isSelected: boolean
  onSelect: (item: VinylRecord) => void
  onToggleFlag: (item: VinylRecord) => void
  onMoveToCollection: (item: VinylRecord) => void
  onEdit: (item: VinylRecord) => void
  onDelete: (item: VinylRecord) => void
  // The artist is already named by the page around the card: the album becomes the title.
  hideArtist?: boolean
}

const overlayButtonStyle = {
  position: "absolute" as const,
  top: "6px",
  width: "30px",
  height: "30px",
  borderRadius: "50%",
  border: "none",
  background: "rgba(0,0,0,0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
}

export default function RecordGridCard({ item, isSelected, onSelect, onToggleFlag, onMoveToCollection, onEdit, onDelete, hideArtist = false }: RecordGridCardProps) {
  const cover = getDisplayCover(item)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pressHandlers, consumeLongPress } = useLongPress(() => setMenuOpen(true))

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
      <div style={{ position: "relative" }}>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            if (consumeLongPress()) return
            onSelect(item)
          }}
          {...pressHandlers}
          aria-label={`${item.artist} ${item.album}`}
          style={{
            WebkitTouchCallout: "none",
            userSelect: "none",
            display: "block",
            width: "100%",
            aspectRatio: "1",
            padding: 0,
            borderRadius: "10px",
            overflow: "hidden",
            background: colors.cover,
            border: `2px solid ${isSelected ? colors.accent : "transparent"}`,
            cursor: "pointer",
          }}
        >
          {cover
            ? <img src={cover} alt="" loading="lazy" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            : <span aria-hidden="true" style={{ fontSize: "32px", color: colors.textTertiary }}>♪</span>}
        </button>
        {item.favorite && (
          <span aria-label="Favorite" style={{ ...overlayButtonStyle, right: "6px", pointerEvents: "none" }}>
            <Star size={16} color={colors.favorite} fill={colors.favorite} />
          </span>
        )}
        {menuOpen && (
          <RecordActionsMenu
            item={item}
            onToggleFlag={onToggleFlag}
            onEdit={onEdit}
            onDelete={onDelete}
            onClose={() => setMenuOpen(false)}
          />
        )}
        {item.status === "wishlist" && (
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onMoveToCollection(item) }}
            aria-label="Add to collection"
            style={{ ...overlayButtonStyle, left: "6px" }}
          >
            <Plus size={16} color="#fff" />
          </button>
        )}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: colors.textPrimary, fontSize: "14px", fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hideArtist ? item.album : item.artist}</div>
        <div style={{ color: colors.textSecondary, fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {(hideArtist ? [item.year] : [item.album, item.year]).filter(Boolean).join(" • ") || " "}
        </div>
      </div>
    </div>
  )
}
