export interface Release {
  id: number
  artist: string
  album: string
  year: string
  formats: string[]
  coverUrl: string
  // Releases sharing a master are editions (pressings, reissues, other formats) of the same album.
  masterId?: number
  country?: string
  label?: string
  catno?: string
  discs?: number
}

export interface DiscogsReleaseResult {
  id: number
  title: string
  year?: number | string
  format?: string[] | string
  formats?: { qty?: string | number }[]
  cover_image?: string
  thumb?: string
  master_id?: number
  country?: string
  label?: string[]
  catno?: string
}

export interface ReleaseGroup {
  key: string
  releases: Release[]
}

export function isVinylRelease(release: Pick<Release, "formats">) {
  return release.formats.some((format) => /^(vinyl|lp|\d+"|\d+ ?inch)$/i.test(format.trim()))
}

// Editions of one album become a single group whose first release is the one to show: a vinyl edition when there is one.
export function groupReleasesByMaster(releases: Release[], vinylFirst: boolean): ReleaseGroup[] {
  const groups = new Map<string, Release[]>()
  for (const release of releases) {
    const key = release.masterId ? `master-${release.masterId}` : `release-${release.id}`
    const group = groups.get(key)
    if (group) group.push(release)
    else groups.set(key, [release])
  }

  const result = [...groups].map(([key, editions]) => ({
    key,
    releases: [...editions.filter(isVinylRelease), ...editions.filter((release) => !isVinylRelease(release))],
  }))
  if (!vinylFirst) return result
  return [...result.filter((group) => isVinylRelease(group.releases[0])), ...result.filter((group) => !isVinylRelease(group.releases[0]))]
}

export interface DiscogsSearchCriteria {
  artist: string
  album: string
  format: string
}

export interface DiscogsArtistSuggestion {
  id: number
  title: string
  thumb?: string
}

export interface DiscogsTrack {
  position?: string
  title: string
  duration?: string
  type_?: string
  sub_tracks?: DiscogsTrack[]
  // Present on compilations, where the album artist is "Various".
  artists?: { name: string }[]
}

export interface DiscogsReleaseDetails {
  // Credited artists: `name` is the canonical Discogs name, `anv` the spelling printed on the sleeve.
  artists?: { id?: number; name?: string; anv?: string }[]
  genres?: string[]
  styles?: string[]
  images?: { uri?: string }[]
  tracklist?: DiscogsTrack[]
  country?: string
  released?: string
  released_formatted?: string
  labels?: { name?: string; catno?: string }[]
  formats?: { qty?: string | number }[]
  community?: { rating?: { average?: number; count?: number } }
}

export interface ReleaseSummary {
  label?: string
  catno?: string
  country?: string
  released?: string
  discs?: number
  rating?: number
  ratingCount?: number
}

// Discogs writes "none" when a label has no catalogue number.
function realCatno(catno?: string) {
  const value = catno?.trim()
  return value && !/^none$/i.test(value) ? value : undefined
}

export function countDiscs(formats?: { qty?: string | number }[]) {
  const total = (formats ?? []).reduce((sum, format) => {
    const qty = Number(format.qty)
    return sum + (Number.isFinite(qty) && qty > 0 ? qty : 0)
  }, 0)
  return total > 0 ? total : undefined
}

// What tells an original pressing from a reissue, taken from the full release.
export function summarizeRelease(details: DiscogsReleaseDetails): ReleaseSummary {
  const label = details.labels?.find((item) => item.name)
  const rating = details.community?.rating
  return {
    label: label?.name,
    catno: realCatno(details.labels?.find((item) => realCatno(item.catno))?.catno),
    country: details.country,
    released: details.released_formatted || details.released || undefined,
    discs: countDiscs(details.formats),
    ...(rating?.average && rating.count ? { rating: rating.average, ratingCount: rating.count } : {}),
  }
}

const VARIOUS_ARTISTS_ID = 194

// The single artist a release is credited to. Collaborations and "Various" compilations have no one artist to group under.
export function artistFromRelease(details: DiscogsReleaseDetails): { id: number; name: string } | null {
  const artists = details.artists ?? []
  if (artists.length !== 1) return null
  const [artist] = artists
  if (!artist.id || !artist.name || artist.id === VARIOUS_ARTISTS_ID) return null
  return { id: artist.id, name: artist.name }
}

export async function fetchDiscogsReleaseDetails(id: number, token?: string, signal?: AbortSignal): Promise<DiscogsReleaseDetails> {
  const params = new URLSearchParams()
  if (token) params.set("token", token)
  const response = await fetch(`https://api.discogs.com/releases/${id}${params.size ? `?${params}` : ""}`, { signal })
  if (!response.ok) throw new Error(`Discogs release request failed (${response.status})`)
  return response.json()
}

export async function fetchRecordDetails(
  record: { artist: string; album: string; discogs_release_id?: number | null },
  token?: string,
  signal?: AbortSignal
): Promise<DiscogsReleaseDetails> {
  if (record.discogs_release_id != null) {
    return fetchDiscogsReleaseDetails(record.discogs_release_id, token, signal)
  }

  const searchUrl = buildDiscogsSearchUrl({ artist: record.artist, album: record.album, format: "Vinyl" }, token)
  const search = await fetch(searchUrl, { signal })
  if (!search.ok) throw new Error(`Discogs search failed (${search.status})`)
  const data = await search.json() as { results?: { id: number }[] }
  const release = data.results?.[0]
  if (release) return fetchDiscogsReleaseDetails(release.id, token, signal)

  const masterUrl = new URL(searchUrl)
  masterUrl.searchParams.set("type", "master")
  masterUrl.searchParams.delete("format")
  const fallback = await fetch(masterUrl.toString(), { signal })
  if (!fallback.ok) throw new Error(`Discogs master search failed (${fallback.status})`)
  const masters = await fallback.json() as { results?: { id: number }[] }
  const master = masters.results?.[0]
  if (!master) return {}
  const params = new URLSearchParams()
  if (token) params.set("token", token)
  const response = await fetch(`https://api.discogs.com/masters/${master.id}${params.size ? `?${params}` : ""}`, { signal })
  if (!response.ok) throw new Error(`Discogs master request failed (${response.status})`)
  return response.json()
}

export function buildDiscogsArtistSearchUrl(query: string, token?: string) {
  const params = new URLSearchParams({
    type: "artist",
    per_page: "10",
    q: query.trim(),
  })
  if (token) params.set("token", token)
  return `https://api.discogs.com/database/search?${params.toString()}`
}

export function buildDiscogsSearchUrl(criteria: DiscogsSearchCriteria, token?: string, page = 1) {
  const params = new URLSearchParams({
    type: "release",
    per_page: "20",
    page: page.toString(),
  })
  // Discogs search titles can omit the numeric suffix used to distinguish artists.
  const artist = criteria.artist.trim().replace(/\s+\(\d+\)$/, "")
  const album = criteria.album.trim()
  const format = criteria.format.trim()

  if (artist) params.set("artist", artist)
  if (album) params.set("release_title", album)
  if (format) params.set("format", format)
  if (token) params.set("token", token)

  return `https://api.discogs.com/database/search?${params.toString()}`
}

// Looser search used as a fallback when the field-based search finds nothing.
export function buildDiscogsFreeTextSearchUrl(query: string, format: string, token?: string) {
  const params = new URLSearchParams({ type: "release", per_page: "20", q: query.trim() })
  if (format.trim()) params.set("format", format.trim())
  if (token) params.set("token", token)
  return `https://api.discogs.com/database/search?${params.toString()}`
}

export function matchesDiscogsArtist(title: string, artistName: string) {
  const separator = title.indexOf(" - ")
  if (separator < 1) return false

  const listedArtist = title.slice(0, separator).split(" = ")[0].trim().replace(/\*$/, "").trim()
  const selectedArtist = artistName.trim()
  const comparisonArtist = /\s+\(\d+\)$/.test(listedArtist)
    ? selectedArtist
    : selectedArtist.replace(/\s+\(\d+\)$/, "")
  return listedArtist.localeCompare(comparisonArtist, undefined, { sensitivity: "accent" }) === 0
}

export function mapDiscogsRelease(release: DiscogsReleaseResult, fallbackArtist: string): Release {
  const separator = release.title.indexOf(" - ")
  const artist = separator > 0 ? release.title.slice(0, separator).trim() : fallbackArtist
  const album = separator > 0 ? release.title.slice(separator + 3).trim() : release.title.trim()
  const formats = Array.isArray(release.format)
    ? release.format
    : release.format ? [release.format] : []

  return {
    id: release.id,
    artist,
    album,
    year: release.year?.toString() ?? "",
    formats,
    coverUrl: release.cover_image || release.thumb || "",
    ...(release.master_id ? { masterId: release.master_id } : {}),
    ...(release.country ? { country: release.country } : {}),
    ...(release.label?.[0] ? { label: release.label[0] } : {}),
    ...(realCatno(release.catno) ? { catno: realCatno(release.catno) } : {}),
    ...(countDiscs(release.formats) ? { discs: countDiscs(release.formats) } : {}),
  }
}