import { useCallback, useState } from "react"
import { Pencil } from "lucide-react"
import { useRecordsStore } from "../../features/records/store/recordsStore"
import TracklistSection from "../../features/records/components/TracklistSection"
import RecordPhotosDialog from "../../features/records/components/RecordPhotosDialog"
import { getDisplayCover } from "../../features/records/utils/photos"
import { useResizablePanelWidth } from "../hooks/useResizablePanelWidth"
import { useEscapeToClose } from "../hooks/useEscapeToClose"
import { colors } from "../../theme"
import "./shell.css"

interface DetailsPanelProps {
  onClose: () => void
  // Wider default for a panel that floats over the content instead of sharing the row.
  overlay?: boolean
}

export default function DetailsPanel({ onClose, overlay = false }: DetailsPanelProps) {
  const selectedRecord = useRecordsStore((state) => state.selectedRecord)
  const setSelectedRecord = useRecordsStore((state) => state.setSelectedRecord)
  const deleteRecord = useRecordsStore((state) => state.deleteRecord)
  const { width, dragging, handleProps } = useResizablePanelWidth(overlay ? 340 : 260)
  useEscapeToClose(onClose)

  const [genre, setGenre] = useState("")
  const [style, setStyle] = useState("")
  const [photosOpen, setPhotosOpen] = useState(false)
  const updateGenreStyle = useCallback((g: string, s: string) => { setGenre(g); setStyle(s) }, [])

  if (!selectedRecord) return null

  async function handleDelete() {
    if (!selectedRecord) return
    if (!window.confirm(`Delete "${selectedRecord.album}" from your records?`)) return
    const deleted = await deleteRecord(selectedRecord.id)
    if (deleted) setSelectedRecord(null)
  }

  return (
    <div className="details-panel" style={{ width: `${width}px` }}>
      <div {...handleProps} className="details-panel__resize" data-dragging={dragging} />

      {/* HEADER */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px",
        borderBottom: `1px solid ${colors.border}`,
        flexShrink: 0,
      }}>
        <span style={{ color: colors.textSecondary, fontSize: "13px" }}>Details</span>
        <button onClick={onClose} style={{ background: "none", border: "none", color: colors.textTertiary, fontSize: "18px", cursor: "pointer" }}>
          ✕
        </button>
      </div>

      {/* SCROLLABLE CONTENT */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>

        {/* COVER */}
        <div style={{
          position: "relative",
          borderRadius: "12px",
          overflow: "hidden",
          aspectRatio: "1",
          background: colors.card,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}>
          {getDisplayCover(selectedRecord) ? (
            <img
              src={getDisplayCover(selectedRecord)}
              alt={selectedRecord.album}
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: "48px" }}>🎵</span>
          )}
          <button
            type="button"
            onClick={() => setPhotosOpen(true)}
            aria-label="Edit cover"
            style={{ position: "absolute", right: "8px", bottom: "8px",             width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.6)", color: "#fff", border: "none", borderRadius: "50%", cursor: "pointer" }}
          >
                        <Pencil size={18} aria-hidden="true" />
          </button>
        </div>
        {photosOpen && <RecordPhotosDialog key={selectedRecord.id} record={selectedRecord} onClose={() => setPhotosOpen(false)} />}

        {/* INFO */}
        <h2 style={{ color: colors.textPrimary, margin: 0, fontSize: "18px" }}>{selectedRecord.artist}</h2>
        <p style={{ color: colors.textSecondary, margin: 0, fontSize: "14px" }}>{selectedRecord.album}</p>

        {selectedRecord.year && (
          <p style={{ color: colors.textTertiary, margin: 0, fontSize: "13px" }}>{selectedRecord.year}</p>
        )}

        {/* GENRE & STYLE */}
        {(genre || style) && (
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {genre && (
              <span style={{
                background: colors.card,
                color: colors.textMuted,
                borderRadius: "20px",
                padding: "4px 12px",
                fontSize: "12px",
              }}>
                {genre}
              </span>
            )}
            {style && (
              <span style={{
                background: colors.card,
                color: colors.accent,
                borderRadius: "20px",
                padding: "4px 12px",
                fontSize: "12px",
              }}>
                {style}
              </span>
            )}
          </div>
        )}

        {/* TRACKLIST */}
        <TracklistSection
          artist={selectedRecord.artist}
          album={selectedRecord.album}
          recordId={selectedRecord.id}
          discogsReleaseId={selectedRecord.discogs_release_id}
          onGenreStyle={updateGenreStyle}
        />

      </div>

      {/* DELETE */}
      <div style={{ padding: "16px", flexShrink: 0, borderTop: `1px solid ${colors.border}` }}>
        <button
          onClick={handleDelete}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "10px",
            border: "none",
            background: colors.card,
            color: colors.danger,
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          Delete vinyl
        </button>
      </div>

    </div>
  )
}