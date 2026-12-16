export interface PreviewQuery {
  artist: string
  title: string
  album?: string
}

export interface PreviewCandidate {
  artistName?: string
  trackName?: string
  collectionName?: string
  previewUrl?: string
}

function plain(value: string | undefined) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

function squash(value: string) {
  return value.replace(/[^\p{L}\p{N}]+/gu, " ").trim()
}

const BENIGN_SUFFIX = "remaster|album version|single version|mono|stereo|deluxe|expanded|bonus"

// Remix, live or acoustic markers are kept so those versions are not mistaken for the original track.
// Guest credits ("feat. X") differ between Discogs and the stores, so they are ignored.
function normalizeTitle(value: string | undefined) {
  return squash(
    plain(value)
      .replace(/[([]\s*(?:feat|featuring|ft|with)\b[^)\]]*[)\]]/g, " ")
      .replace(/\s(?:feat|featuring|ft)\.?\s.*$/, " ")
      .replace(new RegExp(`[([][^)\\]]*(?:${BENIGN_SUFFIX})[^)\\]]*[)\\]]`, "g"), " ")
      .replace(new RegExp(`\\s-\\s.*(?:${BENIGN_SUFFIX}).*$`), " ")
  )
}

function normalizeName(value: string | undefined) {
  return squash(plain(value).replace(/\(\d+\)/g, " ").replace(/^the\s+/, ""))
}

function normalizeAlbum(value: string | undefined) {
  return squash(plain(value).replace(/[([].*?[)\]]/g, " "))
}

function same(a: string, b: string) {
  return a !== "" && a === b
}

function overlaps(a: string, b: string) {
  return a !== "" && b !== "" && (a.includes(b) || b.includes(a))
}

// Picks the iTunes result that really is this track: remixes, live versions and covers by others must not be played.
export function pickPreviewUrl(results: PreviewCandidate[], query: PreviewQuery): string | null {
  const artist = normalizeName(query.artist)
  const title = normalizeTitle(query.title)
  const album = normalizeAlbum(query.album)
  let best: { url: string; score: number } | null = null

  for (const song of results) {
    if (!song.previewUrl) continue
    const songTitle = normalizeTitle(song.trackName)
    const songArtist = normalizeName(song.artistName)
    if (!same(songTitle, title) || !overlaps(songArtist, artist)) continue
    let score = 1
    if (same(songArtist, artist)) score += 1
    if (overlaps(normalizeAlbum(song.collectionName), album)) score += 2
    if (song.trackName?.trim().toLowerCase() === query.title.trim().toLowerCase()) score += 1
    if (!best || score > best.score) best = { url: song.previewUrl, score }
  }
  return best?.url ?? null
}

export function buildItunesSearchUrl(query: PreviewQuery) {
  const params = new URLSearchParams({
    term: `${query.artist.replace(/\s+\(\d+\)$/, "")} ${query.title}`,
    media: "music",
    entity: "song",
    limit: "15",
  })
  return `https://itunes.apple.com/search?${params}`
}

export function previewKey(query: PreviewQuery) {
  return `${normalizeName(query.artist)}|${normalizeTitle(query.title)}`
}
