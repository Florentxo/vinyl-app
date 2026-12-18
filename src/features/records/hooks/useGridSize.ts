import { useState } from "react"

const GRID_SIZE_KEY = "vinyl-grid-size"

export const GRID_SIZE = { min: 110, max: 260, step: 10, default: 150 }

const clamp = (value: number) => Math.min(GRID_SIZE.max, Math.max(GRID_SIZE.min, Math.round(value)))

function readSize() {
  try {
    const stored = localStorage.getItem(GRID_SIZE_KEY)
    return stored === null || !Number.isFinite(Number(stored)) ? GRID_SIZE.default : clamp(Number(stored))
  } catch {
    return GRID_SIZE.default
  }
}

// Minimum width, in px, of a thumbnail in the grid view.
export function useGridSize() {
  const [size, setSize] = useState(readSize)

  function changeSize(next: number) {
    const value = clamp(next)
    setSize(value)
    try { localStorage.setItem(GRID_SIZE_KEY, String(value)) } catch { /* storage unavailable */ }
  }

  return [size, changeSize] as const
}
