import { buildArtistResolver } from "./artistNames"
import { genreKey, genreTokens } from "./genres"
import type { VinylRecord } from "../types/record"

export const GROUP_BY_VALUES = ["none", "artist", "genre", "decade"] as const
export type GroupBy = (typeof GROUP_BY_VALUES)[number]

export const groupOptions: { value: GroupBy; label: string }[] = [
  { value: "none", label: "No grouping" },
  { value: "artist", label: "By artist" },
  { value: "genre", label: "By genre" },
  { value: "decade", label: "By decade" },
]

export interface RecordGroup {
  key: string
  label: string
  items: VinylRecord[]
}

// "1981–1983", or a single year when they all match; empty when no record has a year.
export function yearRange(items: VinylRecord[]) {
  const years = items.map((item) => Number.parseInt(item.year, 10)).filter(Number.isFinite)
  if (years.length === 0) return ""
  const first = Math.min(...years)
  const last = Math.max(...years)
  return first === last ? String(first) : `${first}–${last}`
}

interface GroupId {
  key: string
  label: string
  // Position among the groups; records without the grouped value always come last.
  rank: number
  sortText: string
}

const UNKNOWN_RANK = Number.MAX_SAFE_INTEGER

function groupId(item: VinylRecord, groupBy: "genre" | "decade"): GroupId {
  if (groupBy === "genre") {
    const label = genreTokens(item.genre)[0]
    if (!label) return { key: "", label: "No genre", rank: UNKNOWN_RANK, sortText: "" }
    return { key: genreKey(label), label, rank: 0, sortText: label }
  }
  const year = Number.parseInt(item.year, 10)
  if (!Number.isFinite(year) || year < 1000) return { key: "", label: "Unknown year", rank: UNKNOWN_RANK, sortText: "" }
  const decade = Math.floor(year / 10) * 10
  return { key: String(decade), label: `${decade}s`, rank: decade, sortText: "" }
}

// Groups keep the order of `items` inside each group; the groups themselves are ordered by name
// (or by decade), reversed when `descending` is set.
export function groupRecords(
  items: VinylRecord[],
  groupBy: GroupBy,
  sortKeyOf: (value: string) => string,
  descending = false,
): RecordGroup[] {
  if (groupBy === "none") return [{ key: "all", label: "", items }]

  const resolveArtist = groupBy === "artist" ? buildArtistResolver(items) : null
  const identify = (item: VinylRecord): GroupId => {
    if (!resolveArtist) return groupId(item, groupBy as "genre" | "decade")
    const { key, label } = resolveArtist(item)
    return { key, label, rank: key ? 0 : UNKNOWN_RANK, sortText: sortKeyOf(label) }
  }

  const groups = new Map<string, { group: RecordGroup; id: GroupId }>()
  for (const item of items) {
    const id = identify(item)
    const existing = groups.get(id.key)
    if (existing) existing.group.items.push(item)
    else groups.set(id.key, { group: { key: id.key || "unknown", label: id.label, items: [item] }, id })
  }

  const direction = descending ? -1 : 1
  const sortedGroups = [...groups.values()]
    .sort((a, b) => {
      if (a.id.rank === UNKNOWN_RANK || b.id.rank === UNKNOWN_RANK) return Number(a.id.rank === UNKNOWN_RANK) - Number(b.id.rank === UNKNOWN_RANK)
      if (groupBy === "decade") return (a.id.rank - b.id.rank) * direction
      return a.id.sortText.localeCompare(b.id.sortText, undefined, { sensitivity: "base" }) * direction
    })
    .map(({ group }) => group)

  // An artist's albums are always listed A to Z, whatever the global sort is.
  if (groupBy === "artist") {
    for (const group of sortedGroups) {
      group.items.sort((a, b) => sortKeyOf(a.album).localeCompare(sortKeyOf(b.album), undefined, { sensitivity: "base" }))
    }
  }
  return sortedGroups
}
