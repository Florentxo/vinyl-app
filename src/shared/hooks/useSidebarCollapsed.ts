import { useState } from "react"

import { useBreakpoint } from "./useBreakpoint"

const SIDEBAR_COLLAPSED_KEY = "vinyl-sidebar-collapsed"

function readPreference() {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true"
  } catch {
    return false
  }
}

// Tablet widths always use the icon-only sidebar; the saved preference only applies on desktop.
export function useSidebarCollapsed() {
  const breakpoint = useBreakpoint()
  const [preferCollapsed, setPreferCollapsed] = useState(readPreference)

  function toggle() {
    const next = !preferCollapsed
    setPreferCollapsed(next)
    try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next)) } catch { /* storage unavailable */ }
  }

  return {
    collapsed: breakpoint === "tablet" || preferCollapsed,
    canToggle: breakpoint === "desktop",
    toggle,
  }
}
