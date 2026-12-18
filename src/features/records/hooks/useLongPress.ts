import { useEffect, useRef, type PointerEvent } from "react"

const LONG_PRESS_MS = 500

// Opens a menu on a long press or a right click. `consumeLongPress` tells the click that ends a
// long press to stay quiet, so it does not also select the item.
export function useLongPress(onLongPress: () => void) {
  const callbackRef = useRef(onLongPress)
  const timer = useRef<number | undefined>(undefined)
  const fired = useRef(false)

  useEffect(() => {
    callbackRef.current = onLongPress
  })
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function cancel() {
    window.clearTimeout(timer.current)
  }

  const pressHandlers = {
    onPointerDown: () => {
      fired.current = false
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => { fired.current = true; callbackRef.current() }, LONG_PRESS_MS)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onPointerMove: (event: PointerEvent) => {
      if (Math.abs(event.movementX) + Math.abs(event.movementY) > 4) cancel()
    },
    onContextMenu: (event: { preventDefault: () => void }) => {
      event.preventDefault()
      fired.current = true
      cancel()
      callbackRef.current()
    },
  }

  function consumeLongPress() {
    const wasLongPress = fired.current
    fired.current = false
    return wasLongPress
  }

  return { pressHandlers, consumeLongPress }
}
