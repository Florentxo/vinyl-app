import { describe, expect, it } from "vitest"
import type { User } from "@supabase/supabase-js"
import type { VinylRecord } from "../../features/records/types/record"
import { cacheRecords, cacheUser, clearOfflineCache, getCachedRecords, getCachedUser, isNetworkFailure } from "./cache"

function fakeStore() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

const record = { id: "1", artist: "Daft Punk", album: "Discovery", year: "2001", genre: "Electronic", favorite: false, status: "owned" } satisfies VinylRecord

describe("offline cache", () => {
  it("returns cached records only for the user who cached them", () => {
    const store = fakeStore()
    cacheRecords("alice", [record], store)
    expect(getCachedRecords("alice", store)).toEqual([record])
    expect(getCachedRecords("bob", store)).toBeNull()
  })

  it("ignores corrupted storage", () => {
    const store = fakeStore()
    store.setItem("vinylapp.offline.records", "{not json")
    expect(getCachedRecords("alice", store)).toBeNull()
  })

  it("keeps only the user identity and clears everything on sign out", () => {
    const store = fakeStore()
    cacheUser({ id: "alice", email: "a@b.c", app_metadata: { secret: true } } as unknown as User, store)
    cacheRecords("alice", [record], store)
    expect(getCachedUser(store)).toEqual({ id: "alice", email: "a@b.c" })
    clearOfflineCache(store)
    expect(getCachedUser(store)).toBeNull()
    expect(getCachedRecords("alice", store)).toBeNull()
  })

  it("recognises network failures but not other errors", () => {
    expect(isNetworkFailure(new TypeError("Failed to fetch"))).toBe(true)
    expect(isNetworkFailure({ message: "TypeError: Load failed" })).toBe(true)
    expect(isNetworkFailure({ message: "permission denied for table records" })).toBe(false)
  })
})
