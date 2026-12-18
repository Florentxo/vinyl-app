// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import RecordsList from "./RecordsList"
import type { VinylRecord } from "../types/record"

const store = vi.hoisted(() => ({
  state: {
    selectedRecord: null as unknown,
    setSelectedRecord: vi.fn(),
    deleteRecord: vi.fn(async () => true),
    toggleFavorite: vi.fn(async () => true),
    changeStatus: vi.fn(async () => true),
  },
}))

vi.mock("../store/recordsStore", () => ({
  useRecordsStore: (select: (state: unknown) => unknown) => select(store.state),
}))

const record = (artist: string, album: string, year: string): VinylRecord =>
  ({ id: `${artist}-${album}`, artist, album, year, genre: "Rock", favorite: false, status: "owned" }) as VinylRecord

const items = [
  record("Blink-182", "Enema Of The State", "1999"),
  record("Casiopea", "Jive Jive", "1983"),
  record("Casiopea", "Mint Jams", "1982"),
  record("Casiopea", "Eyes Of The Mind", "1981"),
]

function listElement(props: Partial<React.ComponentProps<typeof RecordsList>> = {}) {
  return (
    <RecordsList
      items={items}
      viewMode="list"
      groupBy="artist"
      gridSize={150}
      isMobile={false}
      loading={false}
      hasError={false}
      sortOrder="artist"
      sortKeyOf={(value) => value}
      expandAll={false}
      onSortChange={() => {}}
      onEdit={() => {}}
      {...props}
    />
  )
}

function renderList(props: Partial<React.ComponentProps<typeof RecordsList>> = {}) {
  return render(listElement(props))
}

afterEach(() => {
  cleanup()
  store.state.selectedRecord = null
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe("RecordsList grouped by artist in a line view", () => {
  it("shows a single-album artist as a normal row and folds the others into one expandable row", () => {
    renderList()
    expect(screen.queryByRole("button", { name: /Blink-182/ })?.getAttribute("aria-expanded")).toBeNull()
    expect(screen.getByText("Enema Of The State")).toBeTruthy()

    const casiopea = screen.getByRole("button", { name: "Casiopea, 3 albums" })
    expect(casiopea.getAttribute("aria-expanded")).toBe("false")
    expect(casiopea.textContent).toContain("3 albums")
    expect(casiopea.textContent).toContain("1981–1983")
    expect(screen.queryByText("Jive Jive")).toBeNull()
  })

  it("reveals and hides the albums when the artist row is toggled", () => {
    renderList()
    const casiopea = screen.getByRole("button", { name: "Casiopea, 3 albums" })

    act(() => { casiopea.click() })
    expect(casiopea.getAttribute("aria-expanded")).toBe("true")
    const albums = screen.getByRole("group", { name: "Albums by Casiopea" })
    expect(albums.textContent).toContain("Jive Jive")
    expect(albums.textContent).toContain("Mint Jams")
    expect(albums.textContent).not.toContain("Casiopea")
    expect(casiopea.getAttribute("aria-controls")).toBe(albums.id)

    act(() => { casiopea.click() })
    expect(screen.queryByRole("group", { name: "Albums by Casiopea" })).toBeNull()
  })

  it("opens every artist while expandAll is set", () => {
    renderList({ expandAll: true })
    expect(screen.getByRole("group", { name: "Albums by Casiopea" })).toBeTruthy()
  })

  it("works the same in the compact view", () => {
    renderList({ viewMode: "compact" })
    act(() => { screen.getByRole("button", { name: "Casiopea, 3 albums" }).click() })
    expect(screen.getByRole("group", { name: "Albums by Casiopea" }).textContent).toContain("Eyes Of The Mind")
  })

  it("keeps a heading per group in the thumbnail view for other groupings", () => {
    renderList({ viewMode: "grid", groupBy: "genre" })
    expect(screen.getByRole("heading", { name: /Rock/ })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Casiopea, 3 albums" })).toBeNull()
  })
})

describe("RecordsList grouped by artist in the thumbnail view", () => {
  const nirvana = ["In Utero", "Nevermind", "Incesticide", "Bleach", "Unplugged"].map((album, index) => record("Nirvana", album, String(1989 + index)))
  const albumButtons = (artist: string) => screen.getAllByRole("button", { name: new RegExp(`^${artist} `) }).map((button) => button.getAttribute("aria-label"))
  const casiopeaCover = (album: string) => screen.getByRole("button", { name: `Casiopea ${album}` })
  const open = () => act(() => { screen.getByRole("button", { name: "Open Casiopea, 3 albums" }).click() })

  it("shows one pile tile per artist with several albums, led by the first album A to Z, and a plain card for the others", () => {
    renderList({ viewMode: "grid" })
    expect(screen.queryByRole("heading")).toBeNull()
    expect(casiopeaCover("Eyes Of The Mind").textContent).toContain("1/3")
    expect(screen.getByText("Eyes Of The Mind · 1981")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Blink-182 Enema Of The State" })).toBeTruthy()
    // The other albums are only reachable by cycling or from the artist's page.
    expect(screen.queryByRole("button", { name: "Casiopea Mint Jams" })).toBeNull()
  })

  it("cycles through the albums with the arrows and wraps around", () => {
    renderList({ viewMode: "grid" })
    act(() => { casiopeaCover("Eyes Of The Mind").focus() })

    act(() => { screen.getByRole("button", { name: "Next album by Casiopea" }).click() })
    expect(casiopeaCover("Jive Jive").textContent).toContain("2/3")
    expect(screen.getByText("Jive Jive · 1983")).toBeTruthy()

    act(() => { screen.getByRole("button", { name: "Next album by Casiopea" }).click() })
    act(() => { screen.getByRole("button", { name: "Next album by Casiopea" }).click() })
    expect(casiopeaCover("Eyes Of The Mind")).toBeTruthy()

    act(() => { screen.getByRole("button", { name: "Previous album by Casiopea" }).click() })
    expect(casiopeaCover("Mint Jams")).toBeTruthy()
  })

  it("cycles with the left and right arrow keys", () => {
    renderList({ viewMode: "grid" })
    fireEvent.keyDown(casiopeaCover("Eyes Of The Mind"), { key: "ArrowRight" })
    expect(casiopeaCover("Jive Jive")).toBeTruthy()
    fireEvent.keyDown(casiopeaCover("Jive Jive"), { key: "ArrowLeft" })
    expect(casiopeaCover("Eyes Of The Mind")).toBeTruthy()
  })

  it("cycles when scrolled sideways but leaves vertical scrolling to the page", () => {
    renderList({ viewMode: "grid" })
    fireEvent.wheel(casiopeaCover("Eyes Of The Mind"), { deltaX: 0, deltaY: 120 })
    expect(casiopeaCover("Eyes Of The Mind")).toBeTruthy()

    fireEvent.wheel(casiopeaCover("Eyes Of The Mind"), { deltaX: 80, deltaY: 4 })
    expect(casiopeaCover("Jive Jive")).toBeTruthy()
  })

  it("cycles on a swipe without selecting the album that was swiped", () => {
    renderList({ viewMode: "grid" })
    const cover = casiopeaCover("Eyes Of The Mind")
    fireEvent.pointerDown(cover, { clientX: 200 })
    fireEvent.pointerUp(cover, { clientX: 120 })
    fireEvent.click(cover)
    expect(casiopeaCover("Jive Jive")).toBeTruthy()
    expect(store.state.setSelectedRecord).not.toHaveBeenCalled()

    fireEvent.click(casiopeaCover("Jive Jive"))
    expect(store.state.setSelectedRecord).toHaveBeenCalledWith(expect.objectContaining({ album: "Jive Jive" }))
  })

  it("selects the album in front when its cover is clicked", () => {
    renderList({ viewMode: "grid" })
    act(() => { casiopeaCover("Eyes Of The Mind").click() })
    expect(store.state.setSelectedRecord).toHaveBeenCalledWith(expect.objectContaining({ album: "Eyes Of The Mind" }))
  })

  it("opens the actions menu of the album in front with a right click, without selecting it", () => {
    renderList({ viewMode: "grid" })
    act(() => { casiopeaCover("Eyes Of The Mind").focus() })
    act(() => { screen.getByRole("button", { name: "Next album by Casiopea" }).click() })
    store.state.setSelectedRecord.mockClear()
    fireEvent.contextMenu(casiopeaCover("Jive Jive"))
    expect(screen.getByRole("menu", { name: "Actions for Jive Jive" })).toBeTruthy()
    fireEvent.click(casiopeaCover("Jive Jive"))
    expect(store.state.setSelectedRecord).not.toHaveBeenCalled()

    act(() => { screen.getByRole("menuitem", { name: "Add to favorites" }).click() })
    expect(store.state.toggleFavorite).toHaveBeenCalledWith("Casiopea-Jive Jive")
    expect(screen.queryByRole("menu")).toBeNull()
  })

  it("opens the menu after a long press, but not when the finger moves to swipe", () => {
    vi.useFakeTimers()
    try {
      renderList({ viewMode: "grid" })
      const cover = casiopeaCover("Eyes Of The Mind")

      fireEvent.pointerDown(cover, { clientX: 100 })
      fireEvent.pointerMove(cover, { clientX: 60, movementX: -40, movementY: 0 })
      act(() => { vi.advanceTimersByTime(700) })
      expect(screen.queryByRole("menu")).toBeNull()
      fireEvent.pointerUp(cover, { clientX: 60 })

      const next = casiopeaCover("Jive Jive")
      fireEvent.pointerDown(next, { clientX: 100 })
      act(() => { vi.advanceTimersByTime(700) })
      expect(screen.getByRole("menu", { name: "Actions for Jive Jive" })).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it("opens the artist's page with the albums A to Z, and leaves the other artists out", () => {
    renderList({ viewMode: "grid" })
    open()

    expect(screen.getByRole("heading", { name: "Casiopea" })).toBeTruthy()
    expect(screen.getByText("3 albums · 1981–1983")).toBeTruthy()
    expect(albumButtons("Casiopea")).toEqual(["Casiopea Eyes Of The Mind", "Casiopea Jive Jive", "Casiopea Mint Jams"])
    expect(screen.queryByRole("button", { name: "Blink-182 Enema Of The State" })).toBeNull()
    // The page names the artist, so cards show the album as their title.
    expect(screen.queryByText("Casiopea", { selector: "div" })).toBeNull()
  })

  it("goes back to the grid with the back button, and with Escape", () => {
    renderList({ viewMode: "grid" })
    open()
    act(() => { screen.getByRole("button", { name: "Back to all artists" }).click() })
    expect(document.activeElement).toBe(casiopeaCover("Eyes Of The Mind"))

    open()
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })) })
    expect(screen.getByRole("button", { name: "Blink-182 Enema Of The State" })).toBeTruthy()
  })

  it("leaves Escape to the details panel while an album is selected", () => {
    store.state.selectedRecord = items[1] as never
    renderList({ viewMode: "grid" })
    open()
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })) })
    expect(screen.getByRole("heading", { name: "Casiopea" })).toBeTruthy()
  })

  it("keeps the usual card actions on the page: select, menu and favorite", () => {
    renderList({ viewMode: "grid" })
    open()

    act(() => { screen.getByRole("button", { name: "Casiopea Mint Jams" }).click() })
    expect(store.state.setSelectedRecord).toHaveBeenCalledWith(expect.objectContaining({ album: "Mint Jams" }))

    fireEvent.contextMenu(screen.getByRole("button", { name: "Casiopea Jive Jive" }))
    act(() => { screen.getByRole("menuitem", { name: "Add to favorites" }).click() })
    expect(store.state.toggleFavorite).toHaveBeenCalledWith("Casiopea-Jive Jive")
  })

  it("closes the page by itself when the artist is left with a single album", () => {
    const { rerender } = renderList({ viewMode: "grid" })
    open()
    expect(screen.getByRole("heading", { name: "Casiopea" })).toBeTruthy()

    rerender(listElement({ viewMode: "grid", items: items.slice(0, 2) }))
    expect(screen.queryByRole("heading", { name: "Casiopea" })).toBeNull()
    expect(screen.getByRole("button", { name: "Casiopea Jive Jive" })).toBeTruthy()
  })

  it("piles at most three covers whatever the number of albums", () => {
    renderList({ viewMode: "grid", items: nirvana })
    const cover = screen.getByRole("button", { name: "Nirvana Bleach" })
    expect(cover.textContent).toContain("1/5")
    expect(cover.querySelectorAll("span[aria-hidden='true']").length).toBeLessThanOrEqual(4)
  })
})
