const LATIN_LETTER = /\p{Script=Latin}/u

// Discogs marks ambiguous names with "(2)" or a trailing "*".
function cleanName(name: string) {
  return name.replace(/\s*\(\d+\)\s*$/, "").replace(/\*+$/, "").trim()
}

// "Latin name = original name" lists the same artist under both spellings.
function nameParts(artist: string) {
  return artist.split(" = ").map(cleanName).filter(Boolean)
}

const normalize = (name: string) => name.normalize("NFKC").toLowerCase()

export interface ArtistIdentity {
  key: string
  label: string
}

export interface ArtistSource {
  artist: string
  discogs_artist_id?: number | null
  discogs_artist_name?: string | null
}

const mostUsed = (counts: Map<string, number>) => [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]

function count(counts: Map<string, number>, value: string) {
  counts.set(value, (counts.get(value) ?? 0) + 1)
}

// Decides which records belong to the same artist.
// - Records with a Discogs artist id are grouped by it: two ids are never merged, whatever the names, and the
//   label is the canonical Discogs name ("Tatsuro Yamashita" for a record credited "Tatsu Yamashita* = 山下達郎*").
// - Records without one join the Discogs artist their printed name belongs to, when that is unambiguous.
// - Otherwise names are merged when listed together anywhere ("A = B"), ignoring "(2)" and "*"; the label is the
//   most used Latin spelling.
export function buildArtistResolver(records: ArtistSource[]): (record: ArtistSource) => ArtistIdentity {
  const idsByName = new Map<string, Set<number>>()
  const canonicalNames = new Map<number, Map<string, number>>()
  const printedNames = new Map<number, Map<string, number>>()

  for (const record of records) {
    const id = record.discogs_artist_id
    if (!id) continue
    const names = nameParts(record.artist)
    const canonical = record.discogs_artist_name ? cleanName(record.discogs_artist_name) : ""
    for (const name of canonical ? [...names, canonical] : names) {
      const key = normalize(name)
      idsByName.set(key, (idsByName.get(key) ?? new Set()).add(id))
    }
    count(canonicalNames.get(id) ?? canonicalNames.set(id, new Map()).get(id)!, canonical || names[0] || "")
    for (const name of names) count(printedNames.get(id) ?? printedNames.set(id, new Map()).get(id)!, name)
  }

  // The Discogs artist an id-less record belongs to, if all its names point to the same one.
  const idFromNames = (names: string[]) => {
    const ids = new Set<number>()
    for (const name of names) idsByName.get(normalize(name))?.forEach((id) => ids.add(id))
    return ids.size === 1 ? [...ids][0] : null
  }

  const parent = new Map<string, string>()
  const find = (name: string): string => {
    const up = parent.get(name) ?? name
    if (up === name) return name
    const root = find(up)
    parent.set(name, root)
    return root
  }

  const nameOnly = records.filter((record) => !record.discogs_artist_id && idFromNames(nameParts(record.artist)) === null)
  for (const record of nameOnly) {
    const ids = nameParts(record.artist).map(normalize)
    for (const id of ids) if (!parent.has(id)) parent.set(id, id)
    for (let i = 1; i < ids.length; i++) parent.set(find(ids[i]), find(ids[0]))
  }

  const spellings = new Map<string, Map<string, number>>()
  for (const record of nameOnly) {
    for (const name of nameParts(record.artist)) {
      if (!LATIN_LETTER.test(name)) continue
      const root = find(normalize(name))
      count(spellings.get(root) ?? spellings.set(root, new Map()).get(root)!, name)
    }
  }

  return (record) => {
    const parts = nameParts(record.artist)
    const id = record.discogs_artist_id || idFromNames(parts)
    if (id) {
      const label = mostUsed(canonicalNames.get(id) ?? new Map()) || mostUsed(printedNames.get(id) ?? new Map()) || parts[0] || "Unknown artist"
      return { key: `id:${id}`, label }
    }
    if (parts.length === 0) return { key: "", label: "Unknown artist" }
    const root = find(normalize(parts[0]))
    return { key: root, label: mostUsed(spellings.get(root) ?? new Map()) ?? parts[0] }
  }
}
