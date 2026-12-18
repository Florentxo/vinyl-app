import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"

import { useEscapeToClose } from "../../../shared/hooks/useEscapeToClose"
import type { VinylRecord } from "../types/record"
import { yearRange } from "../utils/recordGroups"
import { colors } from "../../../theme"

interface ArtistPageProps {
  artist: string
  // Albums of the artist, in the order they should be listed.
  items: VinylRecord[]
  gridSize: number
  onBack: () => void
  // False while something else, such as the details panel, should get the Escape key first.
  escapeEnabled: boolean
  renderAlbum: (item: VinylRecord) => ReactNode
}

// Replaces the grid with one artist's albums; the back button (or Escape) returns to the grid.
export default function ArtistPage({ artist, items, gridSize, onBack, escapeEnabled, renderAlbum }: ArtistPageProps) {
  useEscapeToClose(() => { if (escapeEnabled) onBack() })
  const subtitle = [`${items.length} albums`, yearRange(items)].filter(Boolean).join(" · ")

  return (
    <section aria-label={`Albums by ${artist}`} style={{ flexShrink: 0 }}>
      <div style={headerStyle}>
        <button type="button" autoFocus onClick={onBack} aria-label="Back to all artists" style={backButtonStyle}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
        <h2 style={{ margin: 0, fontSize: "20px", color: colors.textPrimary, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{artist}</h2>
        <span style={{ color: colors.textSecondary, fontSize: "14px", flexShrink: 0 }}>{subtitle}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${gridSize}px, 1fr))`, gap: "18px 14px", paddingTop: "4px" }}>
        {items.map((item) => renderAlbum(item))}
      </div>
    </section>
  )
}

const headerStyle = {
  position: "sticky" as const,
  top: 0,
  zIndex: 4,
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "0 0 14px",
  background: colors.bg,
}

const backButtonStyle = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  flexShrink: 0,
  padding: "7px 14px",
  border: `1px solid ${colors.border}`,
  borderRadius: "20px",
  background: "transparent",
  color: colors.textPrimary,
  fontSize: "14px",
  cursor: "pointer",
}
