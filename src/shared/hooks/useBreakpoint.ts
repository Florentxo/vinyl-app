import { useSyncExternalStore } from "react"

export type Breakpoint = "mobile" | "tablet" | "desktop"

const MOBILE_MAX_WIDTH = 900
const TABLET_MAX_WIDTH = 1200

function readBreakpoint(): Breakpoint {
  if (window.innerWidth < MOBILE_MAX_WIDTH) return "mobile"
  if (window.innerWidth < TABLET_MAX_WIDTH) return "tablet"
  return "desktop"
}

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange)
  return () => window.removeEventListener("resize", onChange)
}

export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(subscribe, readBreakpoint)
}
