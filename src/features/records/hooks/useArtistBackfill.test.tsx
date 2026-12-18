// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useArtistBackfill } from "./useArtistBackfill"
import type { VinylRecord } from "../types/record"

const mocks = vi.hoisted(() => ({
  records: [] as Partial<VinylRecord>[],
  setDiscogsArtist: vi.fn(async () => true),
  fetchDetails: vi.fn(),
}))

vi.mock("../../auth/store/authStore", () => ({
  useAuthStore: (select: (state: unknown) => unknown) => select({ user: { id: "user-1" } }),
}))
vi.mock("../store/recordsStore", () => {
  const state = () => ({ records: mocks.records, offline: false, setDiscogsArtist: mocks.setDiscogsArtist })
  const useRecordsStore = (select: (s: unknown) => unknown) => select(state())
  useRecordsStore.getState = state
  return { useRecordsStore }
})
vi.mock("../../../shared/offline/cache", () => ({ isOffline: () => false }))
vi.mock("../utils/discogs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/discogs")>()),
  fetchDiscogsReleaseDetails: mocks.fetchDetails,
}))

describe("useArtistBackfill", () => {
  beforeEach(() => {
    localStorage.clear()
    mocks.records = [
      { id: "a", discogs_release_id: 11 },
      { id: "b", discogs_release_id: 12, discogs_artist_id: 9 },
      { id: "c" },
    ]
    mocks.setDiscogsArtist.mockClear()
    mocks.fetchDetails.mockReset()
  })
  afterEach(() => vi.restoreAllMocks())

  it("asks Discogs only for records that have a release but no artist yet", async () => {
    mocks.fetchDetails.mockResolvedValue({ artists: [{ id: 5, name: "Tatsuro Yamashita" }] })
    renderHook(() => useArtistBackfill())

    await waitFor(() => expect(mocks.setDiscogsArtist).toHaveBeenCalledWith("a", { id: 5, name: "Tatsuro Yamashita" }))
    expect(mocks.fetchDetails).toHaveBeenCalledTimes(1)
    expect(mocks.fetchDetails.mock.calls[0][0]).toBe(11)
  })

  it("remembers releases that have no single artist and does not ask again", async () => {
    mocks.fetchDetails.mockResolvedValue({ artists: [{ id: 1, name: "A" }, { id: 2, name: "B" }] })
    const first = renderHook(() => useArtistBackfill())
    await waitFor(() => expect(mocks.fetchDetails).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(JSON.parse(localStorage.getItem("vinyl-artist-backfill-skip:user-1") ?? "[]")).toEqual(["a"]))
    first.unmount()

    renderHook(() => useArtistBackfill())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(mocks.fetchDetails).toHaveBeenCalledTimes(1)
    expect(mocks.setDiscogsArtist).not.toHaveBeenCalled()
  })

  it("stops without remembering anything when Discogs rate-limits", async () => {
    mocks.fetchDetails.mockRejectedValue(new Error("Discogs release request failed (429)"))
    renderHook(() => useArtistBackfill())
    await waitFor(() => expect(mocks.fetchDetails).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(localStorage.getItem("vinyl-artist-backfill-skip:user-1")).toBeNull()
    expect(mocks.setDiscogsArtist).not.toHaveBeenCalled()
  })

  it("stops when the artist cannot be saved, instead of continuing through the collection", async () => {
    mocks.records = [{ id: "a", discogs_release_id: 11 }, { id: "d", discogs_release_id: 13 }]
    mocks.fetchDetails.mockResolvedValue({ artists: [{ id: 5, name: "X" }] })
    mocks.setDiscogsArtist.mockResolvedValue(false)
    renderHook(() => useArtistBackfill())
    await waitFor(() => expect(mocks.setDiscogsArtist).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(mocks.fetchDetails).toHaveBeenCalledTimes(1)
  })
})
