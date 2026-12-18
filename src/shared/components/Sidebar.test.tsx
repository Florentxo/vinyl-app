// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Sidebar from "./Sidebar"
import MobileTabBar from "./MobileTabBar"

vi.mock("../../features/auth/store/authStore", () => ({
  useAuthStore: (select: (state: unknown) => unknown) => select({ user: null, signOut: vi.fn() }),
}))
vi.mock("../../features/auth/services/appLogo", () => ({ getAppLogoPath: () => null }))
vi.mock("../../features/records/services/recordPhotos", () => ({ signPaths: vi.fn().mockResolvedValue({}) }))
vi.mock("./AppLogoDialog", () => ({ default: () => null }))

function setWindowWidth(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width })
  act(() => { window.dispatchEvent(new Event("resize")) })
}

function renderSidebar() {
  return render(<MemoryRouter><Sidebar /></MemoryRouter>)
}

const isCollapsed = (container: HTMLElement) => container.querySelector("nav")!.classList.contains("sidebar--collapsed")

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe("Sidebar", () => {
  it("lists Home, Wishlist and Favorites with their labels on desktop", () => {
    setWindowWidth(1400)
    const { container } = renderSidebar()
    expect([...container.querySelectorAll("a")].map((link) => link.textContent)).toEqual(["Home", "Wishlist", "Favorites"])
    expect(isCollapsed(container)).toBe(false)
  })

  it("collapses to icons on demand and remembers the choice", () => {
    setWindowWidth(1400)
    const first = renderSidebar()
    act(() => { screen.getByRole("button", { name: "Collapse sidebar" }).click() })

    expect(isCollapsed(first.container)).toBe(true)
    expect([...first.container.querySelectorAll("a")].map((link) => link.textContent)).toEqual(["", "", ""])
    expect(screen.getByRole("link", { name: "Wishlist" })).toBeTruthy()
    expect(localStorage.getItem("vinyl-sidebar-collapsed")).toBe("true")

    first.unmount()
    expect(isCollapsed(renderSidebar().container)).toBe(true)
  })

  it("is always collapsed on tablets, without a toggle", () => {
    setWindowWidth(1000)
    const { container } = renderSidebar()
    expect(isCollapsed(container)).toBe(true)
    expect(screen.queryByRole("button", { name: /sidebar/ })).toBeNull()
  })

  it("follows the window size when it is resized", () => {
    setWindowWidth(1400)
    const { container } = renderSidebar()
    setWindowWidth(1000)
    expect(isCollapsed(container)).toBe(true)
    setWindowWidth(1400)
    expect(isCollapsed(container)).toBe(false)
  })
})

describe("MobileTabBar", () => {
  it("shows the same destinations in the same order, plus sign out", () => {
    const { container } = render(<MemoryRouter><MobileTabBar /></MemoryRouter>)
    expect([...container.querySelectorAll("a")].map((link) => link.textContent)).toEqual(["Home", "Wishlist", "Favorites"])
    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy()
  })
})
