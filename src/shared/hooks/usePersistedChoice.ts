import { useState } from "react"

// A string setting restricted to `allowed`, remembered in localStorage.
export function usePersistedChoice<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return allowed.find((option) => option === stored) ?? fallback
    } catch {
      return fallback
    }
  })

  function change(next: T) {
    setValue(next)
    try { localStorage.setItem(key, next) } catch { /* storage unavailable */ }
  }

  return [value, change] as const
}
