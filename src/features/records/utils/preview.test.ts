import { describe, expect, it } from "vitest"
import { buildItunesSearchUrl, pickPreviewUrl } from "./preview"

const song = (trackName: string, artistName: string, collectionName: string, previewUrl: string) => ({ trackName, artistName, collectionName, previewUrl })
const query = { artist: "Daft Punk", title: "Aerodynamic", album: "Discovery" }

describe("pickPreviewUrl", () => {
  it("never plays a remix or live version of the track", () => {
    expect(pickPreviewUrl([
      song("Aerodynamic (Daft Punk Remix)", "Daft Punk", "Daft Club", "remix"),
      song("Aerodynamic (Live)", "Daft Punk", "Alive 2007", "live"),
    ], query)).toBeNull()
  })

  it("prefers the version from the same album and ignores other artists", () => {
    expect(pickPreviewUrl([
      song("Aerodynamic", "Some Cover Band", "Discovery", "cover"),
      song("Aerodynamic", "Daft Punk", "Greatest Hits", "compilation"),
      song("Aerodynamic", "Daft Punk", "Discovery", "album"),
    ], query)).toBe("album")
  })

  it("accepts remaster suffixes and Discogs artist numbering", () => {
    expect(pickPreviewUrl([song("Money - 2011 Remaster", "Pink Floyd", "The Dark Side of the Moon", "ok")], { artist: "Pink Floyd (2)", title: "Money" })).toBe("ok")
    expect(pickPreviewUrl([song("Money (Remastered 2011)", "Pink Floyd", "DSOTM", "ok2")], { artist: "Pink Floyd", title: "Money" })).toBe("ok2")
  })

  it("ignores guest credits, which differ between Discogs and the stores", () => {
    expect(pickPreviewUrl([song("Battlecry (feat. Shing02)", "Nujabes", "Samurai Champloo Music Record Departure", "ok")], { artist: "Nujabes", title: "Battlecry" })).toBe("ok")
    expect(pickPreviewUrl([song("Battlecry", "Nujabes", "Departure", "ok2")], { artist: "Nujabes", title: "Battlecry (feat. Shing02)" })).toBe("ok2")
    expect(pickPreviewUrl([song("Battlecry - Remix", "Nujabes", "Departure", "remix")], { artist: "Nujabes", title: "Battlecry" })).toBeNull()
  })

  it("skips results without a preview", () => {
    expect(pickPreviewUrl([{ trackName: "Aerodynamic", artistName: "Daft Punk" }], query)).toBeNull()
  })
})

describe("buildItunesSearchUrl", () => {
  it("searches songs by artist and title without the Discogs number", () => {
    const url = new URL(buildItunesSearchUrl({ artist: "Nirvana (2)", title: "Lithium" }))
    expect(url.searchParams.get("term")).toBe("Nirvana Lithium")
    expect(url.searchParams.get("entity")).toBe("song")
  })
})
