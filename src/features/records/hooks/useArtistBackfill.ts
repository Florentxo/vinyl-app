import { useEffect } from "react"

import { useAuthStore } from "../../auth/store/authStore"
import { useRecordsStore } from "../store/recordsStore"
import { artistFromRelease, fetchDiscogsReleaseDetails } from "../utils/discogs"
import { isOffline } from "../../../shared/offline/cache"

// Discogs allows about 60 requests a minute with a token; stay well below.
const REQUEST_GAP_MS = 1200

function readSkipped(key: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[])
  } catch {
    return new Set()
  }
}

function saveSkipped(key: string, skipped: Set<string>) {
  try { localStorage.setItem(key, JSON.stringify([...skipped])) } catch { /* storage unavailable */ }
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve() }, { once: true })
  })

// Fills in the Discogs artist of records added before it was stored, one release at a time in the background.
// Records Discogs cannot answer for (deleted release, collaboration) are remembered and not asked again.
export function useArtistBackfill() {
  const userId = useAuthStore((state) => state.user?.id)
  const recordCount = useRecordsStore((state) => state.records.length)
  const offline = useRecordsStore((state) => state.offline)

  useEffect(() => {
    if (!userId || offline || recordCount === 0) return
    const controller = new AbortController()
    const skipKey = `vinyl-artist-backfill-skip:${userId}`
    const skipped = readSkipped(skipKey)

    async function run() {
      const store = useRecordsStore.getState()
      const attempted = new Set<string>()
      while (!controller.signal.aborted && !isOffline()) {
        const next = useRecordsStore.getState().records.find(
          (record) => record.discogs_release_id && !record.discogs_artist_id && !skipped.has(record.id) && !attempted.has(record.id),
        )
        if (!next) return
        attempted.add(next.id)

        try {
          const details = await fetchDiscogsReleaseDetails(next.discogs_release_id!, import.meta.env.VITE_DISCOGS_TOKEN, controller.signal)
          if (controller.signal.aborted) return
          const artist = artistFromRelease(details)
          if (!artist) {
            skipped.add(next.id)
            saveSkipped(skipKey, skipped)
          } else if (!await store.setDiscogsArtist(next.id, artist)) {
            // Most likely the database columns do not exist yet: stop instead of hammering Discogs.
            return
          }
        } catch (error) {
          if (controller.signal.aborted) return
          if (/\(404\)/.test(String(error))) {
            skipped.add(next.id)
            saveSkipped(skipKey, skipped)
          } else {
            // Rate limit, server error or no network: try again next time.
            return
          }
        }
        await wait(REQUEST_GAP_MS, controller.signal)
      }
    }

    void run()
    return () => controller.abort()
  }, [userId, offline, recordCount])
}
