import { supabase } from "../../../services/supabase"
import { buildItunesSearchUrl, pickPreviewUrl, previewKey } from "../utils/preview"
import type { PreviewCandidate, PreviewQuery } from "../utils/preview"

// Preview links are signed and expire, so a found link is only reused for a while.
const CACHE_TTL_MS = 20 * 60_000
const cache = new Map<string, { url: string | null; at: number }>()

// Deezer previews are MP3, which every browser plays, but its API has no CORS: the server-side function calls it.
async function searchDeezer(query: PreviewQuery): Promise<PreviewCandidate[]> {
  const { data, error } = await supabase.functions.invoke("track-preview", {
    body: { artist: query.artist.replace(/\s+\(\d+\)$/, ""), title: query.title },
  })
  if (error) throw error
  return (data as { results?: PreviewCandidate[] }).results ?? []
}

// iTunes previews are AAC: not playable in every browser, so it only completes Deezer.
async function searchItunes(query: PreviewQuery, signal?: AbortSignal): Promise<PreviewCandidate[]> {
  if (!new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"')) return []
  const response = await fetch(buildItunesSearchUrl(query), { signal })
  if (!response.ok) throw new Error(`iTunes search failed (${response.status})`)
  return ((await response.json()) as { results?: PreviewCandidate[] }).results ?? []
}

export async function findPreviewUrl(query: PreviewQuery, signal?: AbortSignal): Promise<string | null> {
  const key = previewKey(query)
  const cached = cache.get(key)
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.url

  let failures = 0
  for (const search of [() => searchDeezer(query), () => searchItunes(query, signal)]) {
    try {
      const url = pickPreviewUrl(await search(), query)
      if (url) {
        cache.set(key, { url, at: Date.now() })
        return url
      }
    } catch (error) {
      if (signal?.aborted) throw error
      failures++
    }
  }
  // Only a missing preview is remembered: a network failure must stay retryable.
  if (failures === 2) throw new Error("Could not search for a preview.")
  if (failures === 0) cache.set(key, { url: null, at: Date.now() })
  return null
}
