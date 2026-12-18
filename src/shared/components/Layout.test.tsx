// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import Layout from "./Layout"

const store = vi.hoisted(() => ({ state: { selectedRecord: null as unknown, offline: false, setSelectedRecord: () => {} } }))

vi.mock("../../features/records/store/recordsStore", () => ({
  useRecordsStore: (select: (state: unknown) => unknown) => select(store.state),
}))
vi.mock("./Sidebar", () => ({ default: () => <div data-testid="sidebar" /> }))
vi.mock("./MobileTabBar", () => ({ default: () => <div data-testid="tab-bar" /> }))
vi.mock("./DetailsPanel", () => ({ default: ({ overlay }: { overlay?: boolean }) => <div data-testid="details" data-overlay={String(Boolean(overlay))} /> }))

function renderAt(width: number, selected = false) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width })
  store.state.selectedRecord = selected ? { id: "r1" } : null
  return render(<Layout><p>content</p></Layout>)
}

const has = (container: HTMLElement, id: string) => container.querySelector(`[data-testid="${id}"]`) !== null

afterEach(() => {
  cleanup()
  store.state.offline = false
})

describe("Layout", () => {
  it("uses the sidebar and an in-flow details panel on desktop", () => {
    const { container } = renderAt(1400, true)
    expect(has(container, "sidebar")).toBe(true)
    expect(has(container, "tab-bar")).toBe(false)
    expect(container.querySelector(".app-shell__drawer")).toBeNull()
    expect(container.querySelector('[data-testid="details"]')?.getAttribute("data-overlay")).toBe("false")
  })

  it("floats the details panel over the content on tablets", () => {
    const { container } = renderAt(1000, true)
    expect(has(container, "sidebar")).toBe(true)
    expect(container.querySelector(".app-shell__drawer [data-testid=details]")?.getAttribute("data-overlay")).toBe("true")
  })

  it("swaps the sidebar for the tab bar on phones and leaves details to the records view", () => {
    const { container } = renderAt(600, true)
    expect(has(container, "tab-bar")).toBe(true)
    expect(has(container, "sidebar")).toBe(false)
    expect(has(container, "details")).toBe(false)
  })

  it("shows no details panel without a selected record", () => {
    expect(has(renderAt(1400).container, "details")).toBe(false)
  })

  it("warns when showing the saved offline copy", () => {
    store.state.offline = true
    const { container } = renderAt(1400)
    expect(container.querySelector('[role="status"]')?.textContent).toContain("offline")
  })
})
