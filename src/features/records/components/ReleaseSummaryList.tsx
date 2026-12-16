import { colors } from "../../../theme"
import { summarizeRelease } from "../utils/discogs"
import type { DiscogsReleaseDetails } from "../utils/discogs"

// Label, catalogue number, country, discs and rating: what tells an original pressing from a reissue.
export default function ReleaseSummaryList({ details }: { details: DiscogsReleaseDetails }) {
  const summary = summarizeRelease(details)
  const rows: [string, string][] = [
    ["Label", [summary.label, summary.catno].filter(Boolean).join(" · ")],
    ["Country", summary.country ?? ""],
    ["Released", summary.released ?? ""],
    ["Discs", summary.discs ? String(summary.discs) : ""],
    ["Rating", summary.rating ? `★ ${summary.rating.toFixed(2)} / 5 (${summary.ratingCount} ${summary.ratingCount === 1 ? "vote" : "votes"})` : ""],
  ]
  const known = rows.filter(([, value]) => value)
  if (known.length === 0) return null
  return (
    <dl style={listStyle}>
      {known.map(([name, value]) => (
        <div key={name} style={{ display: "flex", gap: "8px" }}>
          <dt style={nameStyle}>{name}</dt>
          <dd style={valueStyle}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const listStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "3px",
  margin: "0 0 8px",
  padding: "8px 10px",
  background: colors.bgSecondary,
  borderRadius: "6px",
  fontSize: "12px",
}

const nameStyle = {
  flexShrink: 0,
  width: "62px",
  color: colors.textSecondary,
}

const valueStyle = {
  margin: 0,
  color: colors.textPrimary,
  minWidth: 0,
}
