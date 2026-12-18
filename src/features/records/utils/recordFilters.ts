import type { VinylRecord } from "../types/record"

export type ViewType = "collection" | "favorites" | "wishlist"

export interface YearFilter {
  exact: string
  from: string
  to: string
}

export function isInView(item: VinylRecord, type: ViewType) {
  if (type === "favorites") return item.favorite
  if (type === "wishlist") return item.status === "wishlist"
  return item.status === "owned"
}

export function matchesSearchText(item: VinylRecord, search: string) {
  const needle = search.toLowerCase()
  return item.artist.toLowerCase().includes(needle) || item.album.toLowerCase().includes(needle)
}

export function isYearFilterActive({ exact, from, to }: YearFilter) {
  return Boolean(exact || from || to)
}

export function matchesYear(item: VinylRecord, filter: YearFilter) {
  if (!isYearFilterActive(filter)) return true
  const year = Number.parseInt(item.year, 10)
  if (!Number.isFinite(year)) return false
  if (filter.exact) return year === Number(filter.exact)
  let from = filter.from ? Number(filter.from) : -Infinity
  let to = filter.to ? Number(filter.to) : Infinity
  if (from > to) [from, to] = [to, from]
  return year >= from && year <= to
}

export function getDecades(records: VinylRecord[]) {
  return [...new Set(
    records
      .map((record) => Number.parseInt(record.year, 10))
      .filter((year) => Number.isFinite(year) && year >= 1000)
      .map((year) => Math.floor(year / 10) * 10),
  )].sort((a, b) => a - b)
}
