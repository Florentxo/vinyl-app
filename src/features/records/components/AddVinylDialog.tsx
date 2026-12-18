import VinylSearch from "./VinylSearch"
import type { VinylRecord } from "../types/record"
import { colors } from "../../../theme"
import { paddingAboveSafeArea } from "../../../shared/layoutMetrics"
import { closeButtonStyle } from "./viewStyles"

export interface AddVinylPrefill {
  artist: string
  album: string
  alternates?: { artist: string; album: string }
}

interface AddVinylDialogProps {
  isMobile: boolean
  prefill: AddVinylPrefill | null
  onClose: () => void
  onAdd: (record: Omit<VinylRecord, "id" | "favorite" | "status">) => Promise<boolean | void>
}

// Fullscreen on mobile, centered on desktop.
export default function AddVinylDialog({ isMobile, prefill, onClose, onAdd }: AddVinylDialogProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a vinyl"
      style={isMobile ? mobileStyle : overlayStyle}
      onClick={(event) => { event.stopPropagation(); if (!isMobile) onClose() }}
    >
      <div
        style={isMobile ? { display: "flex", flexDirection: "column", flex: 1, minHeight: 0 } : dialogStyle}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h2 style={{ color: colors.textPrimary, margin: 0, fontSize: "18px" }}>Add a vinyl</h2>
          <button onClick={onClose} aria-label="Close" style={closeButtonStyle}>✕</button>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", display: "flex", flexDirection: "column" }}>
          <VinylSearch
            key={prefill ? `${prefill.artist}|${prefill.album}` : "blank"}
            isMobile={isMobile}
            initialArtist={prefill?.artist}
            initialAlbum={prefill?.album}
            alternates={prefill?.alternates}
            onAdd={async (record) => {
              const added = await onAdd(record)
              if (added) onClose()
              return added
            }}
          />
        </div>
      </div>
    </div>
  )
}

const overlayStyle = {
  position: "fixed" as const,
  inset: 0,
  background: "rgba(58,46,34,0.45)",
  zIndex: 200,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
}

const dialogStyle = {
  background: colors.bg,
  borderRadius: "16px",
  width: "100%",
  maxWidth: "640px",
  height: "min(85vh, 760px)",
  padding: "24px",
  boxSizing: "border-box" as const,
  display: "flex",
  flexDirection: "column" as const,
  overflow: "hidden",
}

const mobileStyle = {
  position: "fixed" as const,
  inset: 0,
  background: colors.bg,
  zIndex: 200,
  display: "flex",
  flexDirection: "column" as const,
  padding: "20px",
  paddingBottom: paddingAboveSafeArea(20),
  overflow: "hidden",
}
