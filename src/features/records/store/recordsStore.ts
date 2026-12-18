import { create } from "zustand"
import { supabase } from "../../../services/supabase"
import type { RecordPhoto, VinylRecord } from "../types/record"
import { deleteAllRecordPhotos, signPaths } from "../services/recordPhotos"
import { newId } from "../utils/id"
import { useAuthStore } from "../../auth/store/authStore"
import { cacheRecords, getCachedRecords, isNetworkFailure, isOffline } from "../../../shared/offline/cache"

interface RecordsStore {
  records: VinylRecord[]
  selectedRecord: VinylRecord | null
  loading: boolean
  error: string | null
  // True while showing the saved copy of the collection because the network was unreachable.
  offline: boolean

  fetchRecords: () => Promise<boolean>
  setSelectedRecord: (record: VinylRecord | null) => void
  clearError: () => void
  addRecord: (record: Omit<VinylRecord, "id">) => Promise<boolean>
  deleteRecord: (id: string) => Promise<boolean>
  toggleFavorite: (id: string) => Promise<boolean>
  changeStatus: (id: string, status: "owned" | "wishlist") => Promise<boolean>
  moveToCollection: (id: string) => Promise<boolean>
  setCustomCover: (id: string, photo: RecordPhoto | null) => Promise<boolean>
  syncGenre: (id: string, genre: string) => Promise<boolean>
  setDiscogsArtist: (id: string, artist: { id: number; name: string }) => Promise<boolean>
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String(error.message)
  }
  return fallback
}

async function getCurrentUserId() {
  if (isOffline()) throw new Error("You are offline. Reconnect to change your collection.")
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const userId = data.session?.user.id
  if (!userId) throw new Error("You must be signed in to change your collection.")
  return userId
}

export const useRecordsStore = create<RecordsStore>((set, get) => ({
  records: [],
  selectedRecord: null,
  loading: false,
  error: null,
  offline: false,

  fetchRecords: async () => {
    set({ loading: true, error: null, records: [], selectedRecord: null })
    const knownUserId = useAuthStore.getState().user?.id
    try {
      if (isOffline()) throw new Error("offline")
      const userId = await getCurrentUserId()
      const { data, error } = await supabase
        .from("records")
        .select("*")
        .eq("user_id", userId)
      if (error) throw error
      const records = (data ?? []) as VinylRecord[]
      const coverPaths = records.flatMap((r) => r.cover_source === "custom" && r.custom_cover_path ? [r.custom_cover_path] : [])
      // A failure to sign covers must not hide the collection; it falls back to Discogs covers.
      const urls = await signPaths(coverPaths).catch(() => ({} as Record<string, string>))
      const loaded = records.map((r) =>
        r.custom_cover_path && urls[r.custom_cover_path] ? { ...r, custom_cover_url: urls[r.custom_cover_path] } : r
      )
      set({ records: loaded, offline: false })
      cacheRecords(userId, loaded)
      return true
    } catch (error) {
      const cached = knownUserId && isNetworkFailure(error) ? getCachedRecords(knownUserId) : null
      if (cached) {
        set({ records: cached, offline: true })
        return true
      }
      set({ error: isNetworkFailure(error) ? "You are offline and no saved collection is available yet." : getErrorMessage(error, "Could not load your records.") })
      return false
    } finally {
      set({ loading: false })
    }
  },

  setSelectedRecord: (record) => set({ selectedRecord: record }),
  clearError: () => set({ error: null }),

  addRecord: async (record) => {
    const { records } = get()
    const alreadyExists = records.some(
      (r) =>
        r.artist.toLowerCase().trim() === record.artist.toLowerCase().trim() &&
        r.album.toLowerCase().trim() === record.album.toLowerCase().trim()
    )
    if (alreadyExists) {
      set({ error: "This record is already in your collection." })
      return false
    }

    set({ error: null })
    try {
      const user_id = await getCurrentUserId()
      const recordWithUser = { ...record, id: newId(), user_id }
      const { error } = await supabase.from("records").insert(recordWithUser)
      if (error) throw error
      set((state) => ({ records: [...state.records, recordWithUser] }))
      return true
    } catch (error) {
      set({ error: getErrorMessage(error, "Could not add this record.") })
      return false
    }
  },

  deleteRecord: async (id) => {
    set({ error: null })
    try {
      const userId = await getCurrentUserId()
      await deleteAllRecordPhotos(id)
      const { error } = await supabase
        .from("records")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      set((state) => ({
        records: state.records.filter((record) => record.id !== id),
        selectedRecord: state.selectedRecord?.id === id ? null : state.selectedRecord,
      }))
      return true
    } catch (error) {
      set({ error: getErrorMessage(error, "Could not delete this record.") })
      return false
    }
  },

  toggleFavorite: async (id) => {
    const record = get().records.find((r) => r.id === id)
    if (!record) return false
    set({ error: null })
    try {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from("records")
        .update({ favorite: !record.favorite })
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      set((state) => ({
        records: state.records.map((item) =>
          item.id === id ? { ...item, favorite: !record.favorite } : item
        ),
      }))
      return true
    } catch (error) {
      set({ error: getErrorMessage(error, "Could not update this record.") })
      return false
    }
  },

  changeStatus: async (id, status) => {
    set({ error: null })
    try {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from("records")
        .update({ status })
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      set((state) => ({
        records: state.records.map((record) => record.id === id ? { ...record, status } : record),
      }))
      return true
    } catch (error) {
      set({ error: getErrorMessage(error, "Could not update this record.") })
      return false
    }
  },

  moveToCollection: (id) => get().changeStatus(id, "owned"),

  syncGenre: async (id, genre) => {
    const record = get().records.find((r) => r.id === id)
    if (!record || !genre || record.genre === genre) return false
    try {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from("records")
        .update({ genre })
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      const apply = (item: VinylRecord): VinylRecord => item.id === id ? { ...item, genre } : item
      set((state) => ({
        records: state.records.map(apply),
        selectedRecord: state.selectedRecord ? apply(state.selectedRecord) : null,
      }))
      return true
    } catch {
      return false
    }
  },

  setDiscogsArtist: async (id, artist) => {
    const changes = { discogs_artist_id: artist.id, discogs_artist_name: artist.name }
    try {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from("records")
        .update(changes)
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      const apply = (item: VinylRecord): VinylRecord => item.id === id ? { ...item, ...changes } : item
      set((state) => ({
        records: state.records.map(apply),
        selectedRecord: state.selectedRecord ? apply(state.selectedRecord) : null,
      }))
      return true
    } catch {
      return false
    }
  },

  setCustomCover: async (id, photo) => {
    set({ error: null })
    try {
      const userId = await getCurrentUserId()
      const changes = photo
        ? { cover_source: "custom" as const, custom_cover_path: photo.path }
        : { cover_source: "discogs" as const, custom_cover_path: null }
      const { error } = await supabase
        .from("records")
        .update(changes)
        .eq("id", id)
        .eq("user_id", userId)
      if (error) throw error
      const apply = (record: VinylRecord): VinylRecord =>
        record.id === id ? { ...record, ...changes, custom_cover_url: photo?.url } : record
      set((state) => ({
        records: state.records.map(apply),
        selectedRecord: state.selectedRecord ? apply(state.selectedRecord) : null,
      }))
      return true
    } catch (error) {
      set({ error: getErrorMessage(error, "Could not update the cover.") })
      return false
    }
  },
}))

// Keep the saved copy in step with changes made online (add, delete, favorite...).
useRecordsStore.subscribe((state, previous) => {
  const userId = useAuthStore.getState().user?.id
  if (userId && !state.loading && !state.offline && state.records !== previous.records) cacheRecords(userId, state.records)
})