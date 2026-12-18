import { useEffect, useRef } from "react"

// Calls onEscape when Escape is pressed, unless an open dialog or menu is the one meant to handle it.
export function useEscapeToClose(onEscape: () => void) {
  const callbackRef = useRef(onEscape)
  useEffect(() => {
    callbackRef.current = onEscape
  })

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return
      if (document.querySelector('[role="dialog"], [role="menu"]')) return
      callbackRef.current()
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])
}
