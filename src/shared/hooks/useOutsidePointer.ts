import { useEffect, useRef } from "react"

// Calls onOutside when a pointer press lands outside every ref while `active`.
export function useOutsidePointer(
  active: boolean,
  refs: Array<{ current: Node | null }>,
  onOutside: () => void,
) {
  const refsRef = useRef(refs)
  const callbackRef = useRef(onOutside)
  useEffect(() => {
    refsRef.current = refs
    callbackRef.current = onOutside
  })

  useEffect(() => {
    if (!active) return
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (refsRef.current.some((ref) => ref.current?.contains(target))) return
      callbackRef.current()
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [active])
}
