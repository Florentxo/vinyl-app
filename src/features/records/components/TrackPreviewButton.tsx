import { useEffect } from "react"
import { AlertCircle, Loader, Pause, Play } from "lucide-react"
import { colors } from "../../../theme"
import { stopTrackPreview, toggleTrackPreview, useTrackPreview } from "../services/trackPreview"
import { previewKey } from "../utils/preview"
import type { PreviewQuery } from "../utils/preview"

export default function TrackPreviewButton({ query }: { query: PreviewQuery }) {
  const status = useTrackPreview(query)
  const key = previewKey(query)

  // Leaving the list (closing a panel, changing record) must not leave music playing.
  useEffect(() => () => stopTrackPreview(key), [key])

  const label = {
    idle: `Play a 30 second preview of ${query.title}`,
    loading: "Loading preview",
    playing: `Stop the preview of ${query.title}`,
    unavailable: "No preview available for this track",
    error: `Preview could not be played (network problem or unsupported browser). Try again: ${query.title}`,
  }[status]
  const Icon = status === "playing" ? Pause : status === "loading" ? Loader : status === "idle" ? Play : AlertCircle

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={status === "playing"}
      disabled={status === "unavailable"}
      onClick={() => { void toggleTrackPreview(query) }}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: "24px",
        height: "24px",
        padding: 0,
        border: `1px solid ${status === "playing" ? colors.accent : colors.border}`,
        borderRadius: "50%",
        background: status === "playing" ? colors.accent : "transparent",
        color: status === "playing" ? "#fff" : status === "unavailable" || status === "error" ? colors.textTertiary : colors.textMuted,
        cursor: status === "unavailable" ? "default" : "pointer",
        opacity: status === "unavailable" ? 0.5 : 1,
      }}
    >
      <Icon size={12} aria-hidden="true" />
    </button>
  )
}
