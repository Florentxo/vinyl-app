import type { ReactNode } from "react"
import { Copy, Download, Pencil, Share2, Star, Trash2 } from "lucide-react"

import type { VinylRecord } from "../types/record"
import { getDisplayCover } from "../utils/photos"
import { colors } from "../../../theme"

interface RecordActionsMenuProps {
  item: VinylRecord
  onToggleFlag: (item: VinylRecord) => unknown
  onEdit: (item: VinylRecord) => unknown
  onDelete: (item: VinylRecord) => unknown
  onClose: () => void
}

const menuItemStyle = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  width: "100%",
  padding: "10px 14px",
  background: "none",
  border: "none",
  color: colors.textPrimary,
  fontSize: "14px",
  textAlign: "left" as const,
  cursor: "pointer",
}

async function fetchCoverFile(url: string, name: string) {
  const blob = await (await fetch(url)).blob()
  return new File([blob], `${name}.jpg`, { type: blob.type || "image/jpeg" })
}

// Actions menu of a record, drawn over its parent (which must be positioned) with a click-away backdrop.
export default function RecordActionsMenu({ item, onToggleFlag, onEdit, onDelete, onClose }: RecordActionsMenuProps) {
  const cover = getDisplayCover(item)
  const title = `${item.artist} - ${item.album}`

  async function share() {
    try {
      const file = cover ? await fetchCoverFile(cover, title).catch(() => null) : null
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title })
      else if (navigator.share) await navigator.share({ title, text: title })
      else await navigator.clipboard.writeText(title)
    } catch { /* share cancelled */ }
  }

  async function saveToPhotos() {
    if (!cover) return
    try {
      const file = await fetchCoverFile(cover, title)
      // The share sheet offers "Save Image" on mobile.
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return }
      const href = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = href
      link.download = file.name
      link.click()
      URL.revokeObjectURL(href)
    } catch { /* save cancelled */ }
  }

  function run(action: () => unknown) {
    return (event: { stopPropagation: () => void }) => { event.stopPropagation(); onClose(); void action() }
  }

  const entries: { label: string; icon: ReactNode; action: () => unknown; hidden?: boolean }[] = [
    { label: item.favorite ? "Remove from favorites" : "Add to favorites", icon: <Star size={16} />, action: () => onToggleFlag(item) },
    { label: "Edit", icon: <Pencil size={16} />, action: () => onEdit(item) },
    { label: "Share", icon: <Share2 size={16} />, action: share },
    { label: "Save to Photos", icon: <Download size={16} />, action: saveToPhotos, hidden: !cover },
    { label: "Copy", icon: <Copy size={16} />, action: () => navigator.clipboard.writeText(title) },
    {
      label: "Delete",
      icon: <Trash2 size={16} />,
      action: () => { if (window.confirm(`Delete "${item.album}" by ${item.artist} from your records?`)) onDelete(item) },
    },
  ]

  return (
    <>
      <div onClick={run(() => {})} style={{ position: "fixed", inset: 0, zIndex: 50 }} />
      <div role="menu" aria-label={`Actions for ${item.album}`} style={{ position: "absolute", top: "8px", left: "8px", right: "8px", zIndex: 51, background: colors.cover, border: "1px solid rgba(255,255,255,0.15)", borderRadius: "10px", boxShadow: "0 6px 20px rgba(0,0,0,0.5)", overflow: "hidden" }}>
        {entries.filter((entry) => !entry.hidden).map((entry) => (
          <button key={entry.label} type="button" role="menuitem" style={menuItemStyle} onClick={run(entry.action)}>
            {entry.icon}{entry.label}
          </button>
        ))}
      </div>
    </>
  )
}
