import { describe, expect, it } from "vitest"

import { getDecades, matchesYear } from "./recordFilters"
import { groupRecords } from "./recordGroups"
import { sortRecords } from "./recordSort"
import type { VinylRecord } from "../types/record"

const record = (artist: string, album: string, year: string, genre = ""): VinylRecord =>
  ({ id: `${artist}-${album}`, artist, album, year, genre, favorite: false, status: "owned" }) as VinylRecord

const identity = (value: string) => value

describe("sortRecords", () => {
  const items = [record("B", "x", "1990"), record("A", "y", ""), record("C", "z", "1970")]

  it("sorts by artist and does not mutate the input", () => {
    expect(sortRecords(items, "artist", identity).map((r) => r.artist)).toEqual(["A", "B", "C"])
    expect(items[0].artist).toBe("B")
  })

  it("puts records without a year last for both year orders", () => {
    expect(sortRecords(items, "year-newest", identity).map((r) => r.artist)).toEqual(["B", "C", "A"])
    expect(sortRecords(items, "year-oldest", identity).map((r) => r.artist)).toEqual(["C", "B", "A"])
  })

  it("lists an artist's albums A to Z under every primary sort", () => {
    const nirvana = [
      record("Nirvana", "MTV Unplugged In New York", "1994"),
      record("Nirvana", "Nevermind", "1991"),
      record("Nirvana", "In Utero", "1993"),
      record("Nirvana", "Incesticide", "1992"),
    ]
    const albums = (order: Parameters<typeof sortRecords>[1]) => sortRecords(nirvana, order, identity).map((r) => r.album)
    const alphabetical = ["In Utero", "Incesticide", "MTV Unplugged In New York", "Nevermind"]
    expect(albums("artist")).toEqual(alphabetical)
    expect(albums("artist-desc")).toEqual(alphabetical)
    expect(albums("genre")).toEqual(alphabetical)
    // A year sort keeps its own order for different years; the album order only breaks ties.
    expect(albums("year-oldest")).toEqual(["Nevermind", "Incesticide", "In Utero", "MTV Unplugged In New York"])
  })

  it("falls back to the same artist-then-album order when years are equal or missing", () => {
    const same = [record("B", "b", "2000"), record("A", "z", "2000"), record("A", "a", "2000")]
    expect(sortRecords(same, "year-newest", identity).map((r) => `${r.artist}${r.album}`)).toEqual(["Aa", "Az", "Bb"])
  })
})

describe("year filter", () => {
  it("swaps an inverted range and rejects records without a year", () => {
    expect(matchesYear(record("A", "a", "1985"), { exact: "", from: "1990", to: "1980" })).toBe(true)
    expect(matchesYear(record("A", "a", ""), { exact: "", from: "1980", to: "" })).toBe(false)
  })

  it("lists distinct decades in ascending order", () => {
    expect(getDecades([record("A", "a", "1994"), record("B", "b", "1971"), record("C", "c", "1999")])).toEqual([1970, 1990])
  })
})

describe("groupRecords", () => {
  const items = [
    record("A", "a1", "1994", "Rock / Indie"),
    record("B", "b1", "", ""),
    record("A", "a2", "1971", "rock"),
    record("C", "c1", "2003", "Electronic"),
  ]
  const summary = (groups: ReturnType<typeof groupRecords>) => groups.map((g) => `${g.label}:${g.items.map((r) => r.album).join(",")}`)

  it("merges the spellings Discogs lists for one artist", () => {
    const artists = [
      record("Miki Matsubara = 松原みき*", "Pocket Park", "1980"),
      record("Miki Matsubara", "Cupid", "1981"),
      record("Tatsu Yamashita* = 山下達郎*", "It's A Poppin' Time", "1978"),
      record("山下達郎*", "Spacy", "1977"),
      record("Blink-182 (2)", "Enema", "1999"),
    ]
    expect(summary(groupRecords(artists, "artist", identity))).toEqual([
      "Blink-182:Enema",
      "Miki Matsubara:Cupid,Pocket Park",
      "Tatsu Yamashita:It's A Poppin' Time,Spacy",
    ])
  })

  it("returns a single unlabeled group when grouping is off", () => {
    const groups = groupRecords(items, "none", identity)
    expect(groups).toHaveLength(1)
    expect(groups[0].label).toBe("")
  })

  it("groups by artist and lists each artist's albums A to Z whatever the incoming order", () => {
    const shuffled = [record("A", "Zebra", "2000"), record("B", "b1", "1990"), record("A", "alpha", "2010"), record("A", "Mid", "1980")]
    expect(summary(groupRecords(shuffled, "artist", identity))).toEqual(["A:alpha,Mid,Zebra", "B:b1"])
    expect(summary(groupRecords(shuffled, "artist", identity, true))).toEqual(["B:b1", "A:alpha,Mid,Zebra"])
  })

  it("merges genres that differ only by case or style and puts records without one last", () => {
    expect(summary(groupRecords(items, "genre", identity))).toEqual(["Electronic:c1", "Rock:a1,a2", "No genre:b1"])
  })

  it("orders decades and reverses them when descending, always keeping unknown last", () => {
    expect(summary(groupRecords(items, "decade", identity))).toEqual(["1970s:a2", "1990s:a1", "2000s:c1", "Unknown year:b1"])
    expect(summary(groupRecords(items, "decade", identity, true))).toEqual(["2000s:c1", "1990s:a1", "1970s:a2", "Unknown year:b1"])
  })
})
