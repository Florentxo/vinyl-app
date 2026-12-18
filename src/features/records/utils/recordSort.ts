import type { VinylRecord } from "../types/record"

export type SortOrder = "artist" | "artist-desc" | "album" | "album-desc" | "genre" | "genre-desc" | "year-newest" | "year-oldest"

// Whether the sort runs from Z to A / newest to oldest, which group order should follow.
export const isDescendingSort = (order: SortOrder) => order.endsWith("-desc") || order === "year-newest"

export const sortOptions: { value: SortOrder; label: string }[] = [
  { value: "artist", label: "Artist A-Z" },
  { value: "artist-desc", label: "Artist Z-A" },
  { value: "album", label: "Album A-Z" },
  { value: "album-desc", label: "Album Z-A" },
  { value: "genre", label: "Genre A-Z" },
  { value: "genre-desc", label: "Genre Z-A" },
  { value: "year-newest", label: "Year : Newest" },
  { value: "year-oldest", label: "Year : Oldest" },
]

const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" })

export function sortRecords(items: VinylRecord[], sortOrder: SortOrder, sortKeyOf: (value: string) => string) {
  return [...items].sort((a, b) => {
    const artistOrder = compareText(sortKeyOf(a.artist), sortKeyOf(b.artist))
    const albumOrder = compareText(sortKeyOf(a.album), sortKeyOf(b.album))
    // Whatever the primary sort, records tied on it are listed by artist, then album A to Z.
    const byArtistThenAlbum = artistOrder || albumOrder
    if (sortOrder === "artist-desc") return -artistOrder || albumOrder
    if (sortOrder === "album" || sortOrder === "album-desc") {
      if (albumOrder !== 0) return sortOrder === "album-desc" ? -albumOrder : albumOrder
      return artistOrder
    }
    if (sortOrder === "genre" || sortOrder === "genre-desc") {
      const genreA = a.genre.trim()
      const genreB = b.genre.trim()
      if (Boolean(genreA) !== Boolean(genreB)) return genreA ? -1 : 1
      const genreOrder = compareText(genreA, genreB)
      return (sortOrder === "genre-desc" ? -genreOrder : genreOrder) || byArtistThenAlbum
    }
    if (sortOrder === "year-newest" || sortOrder === "year-oldest") {
      const yearA = Number.parseInt(a.year, 10)
      const yearB = Number.parseInt(b.year, 10)
      const hasYearA = Number.isFinite(yearA)
      const hasYearB = Number.isFinite(yearB)

      if (hasYearA !== hasYearB) return hasYearA ? -1 : 1
      if (hasYearA && hasYearB && yearA !== yearB) {
        return sortOrder === "year-newest" ? yearB - yearA : yearA - yearB
      }
    }
    return byArtistThenAlbum
  })
}
