import { describe, expect, it } from "vitest"

import { buildArtistResolver } from "./artistNames"
import { artistFromRelease } from "./discogs"
import { groupRecords } from "./recordGroups"
import type { VinylRecord } from "../types/record"

const record = (artist: string, album: string, discogs?: [number, string]): VinylRecord =>
  ({
    id: `${artist}-${album}`, artist, album, year: "2000", genre: "", favorite: false, status: "owned",
    ...(discogs ? { discogs_artist_id: discogs[0], discogs_artist_name: discogs[1] } : {}),
  }) as VinylRecord

const identity = (value: string) => value
const summary = (items: VinylRecord[]) => groupRecords(items, "artist", identity).map((group) => `${group.label}:${group.items.map((item) => item.album).join(",")}`)

describe("grouping by Discogs artist", () => {
  const tatsuro: [number, string] = [1234, "Tatsuro Yamashita"]

  it("merges differently credited records of one Discogs artist under its canonical name", () => {
    expect(summary([
      record("Tatsu Yamashita* = 山下達郎*", "It's A Poppin' Time", tatsuro),
      record("Tatsuro Yamashita", "For You", tatsuro),
      record("山下達郎*", "Spacy", tatsuro),
    ])).toEqual(["Tatsuro Yamashita:For You,It's A Poppin' Time,Spacy"])
  })

  it("never merges two Discogs artists, even with the same name", () => {
    expect(summary([
      record("Justice", "Cross", [1, "Justice"]),
      record("Justice (3)", "Audio, Video, Disco", [2, "Justice (3)"]),
    ])).toHaveLength(2)
  })

  it("lets a record without an id join the Discogs artist its printed name belongs to", () => {
    expect(summary([
      record("Tatsu Yamashita* = 山下達郎*", "It's A Poppin' Time", tatsuro),
      record("Tatsu Yamashita* = 山下達郎*", "Old record"),
      record("Tatsuro Yamashita", "Other old record"),
    ])).toEqual(["Tatsuro Yamashita:It's A Poppin' Time,Old record,Other old record"])
  })

  it("keeps a name that points to two Discogs artists in its own group", () => {
    const groups = summary([
      record("Justice", "Cross", [1, "Justice"]),
      record("Justice", "Audio, Video, Disco", [2, "Justice (3)"]),
      record("Justice", "No id"),
    ])
    expect(groups).toHaveLength(3)
  })

  it("falls back to merging names listed together when no id is known", () => {
    expect(summary([
      record("Miki Matsubara = 松原みき*", "Pocket Park"),
      record("Miki Matsubara", "Cupid"),
    ])).toEqual(["Miki Matsubara:Cupid,Pocket Park"])
  })

  it("exposes a stable key per Discogs artist", () => {
    const resolve = buildArtistResolver([record("A", "x", [7, "Artist A"])])
    expect(resolve(record("Whatever", "y", [7, "Artist A"])).key).toBe("id:7")
  })
})

describe("artistFromRelease", () => {
  it("returns the canonical name and id of a single credited artist", () => {
    expect(artistFromRelease({ artists: [{ id: 5, name: "Tatsuro Yamashita", anv: "Tatsu Yamashita" }] })).toEqual({ id: 5, name: "Tatsuro Yamashita" })
  })

  it("has no single artist for collaborations, compilations or missing credits", () => {
    expect(artistFromRelease({ artists: [{ id: 1, name: "A" }, { id: 2, name: "B" }] })).toBeNull()
    expect(artistFromRelease({ artists: [{ id: 194, name: "Various" }] })).toBeNull()
    expect(artistFromRelease({ artists: [{ name: "No id" }] })).toBeNull()
    expect(artistFromRelease({})).toBeNull()
  })
})
