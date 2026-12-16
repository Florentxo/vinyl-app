import { colors } from "../../../theme"
import type { DiscogsTrack } from "../utils/discogs"
import TrackPreviewButton from "./TrackPreviewButton"

interface TracklistProps {
  tracks: DiscogsTrack[]
  // When known, each track gets a play button for a short preview.
  artist?: string
  album?: string
}

export default function Tracklist({ tracks, artist, album }: TracklistProps) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: "13px" }}>
      {tracks.map((track, index) => {
        const trackArtist = track.artists?.[0]?.name ?? artist
        const canPreview = Boolean(trackArtist) && !/^various/i.test(trackArtist ?? "") && Boolean(track.title) && (!track.type_ || track.type_ === "track")
        return (
          <li key={index} style={{ padding: "8px 0", borderBottom: `1px solid ${colors.border}` }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              {artist !== undefined && (
                <span style={{ width: "24px", flexShrink: 0, display: "flex" }}>
                  {canPreview && <TrackPreviewButton query={{ artist: trackArtist!, title: track.title, album }} />}
                </span>
              )}
              <span style={{ color: colors.textMuted }}>{track.position}</span>
              <span style={{ flex: 1, color: colors.textPrimary, fontWeight: track.type_ === "heading" ? "bold" : "normal" }}>{track.title}</span>
              {track.duration && <span style={{ color: colors.textMuted }}>{track.duration}</span>}
            </div>
            {track.sub_tracks && <Tracklist tracks={track.sub_tracks} artist={artist} album={album} />}
          </li>
        )
      })}
    </ul>
  )
}
