import { useEffect, useRef, useState, type ReactNode } from "react"

import { useOutsidePointer } from "../../../shared/hooks/useOutsidePointer"
import "./toolbar.css"

interface OptionMenuProps<T extends string> {
  label: string
  icon: ReactNode
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  // Highlights the trigger, e.g. when a non-default option is applied.
  highlighted?: boolean
}

// Icon button that opens a keyboard-navigable single-choice menu.
export default function OptionMenu<T extends string>({ label, icon, options, value, onChange, highlighted = false }: OptionMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const controlRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const menuId = `option-menu-${label.toLowerCase().replace(/\s+/g, "-")}`

  useOutsidePointer(open, [controlRef], () => setOpen(false))

  useEffect(() => {
    if (!open) return

    const selectedIndex = options.findIndex((option) => option.value === value)
    optionRefs.current[selectedIndex]?.focus()

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }

    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [open, options, value])

  return (
    <div ref={controlRef} style={{ display: "flex", flex: "0 0 auto" }}>
      <div style={{ position: "relative" }}>
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") setOpen(true)
          }}
          className={open || highlighted ? "icon-button icon-button--active" : "icon-button"}
        >
          {icon}
        </button>
        {open && (
          <div
            id={menuId}
            role="menu"
            aria-label={label}
            className="option-menu__list"
            onKeyDown={(event) => {
              const currentIndex = options.findIndex((option) => option.value === value)
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault()
                const direction = event.key === "ArrowDown" ? 1 : -1
                const nextIndex = (currentIndex + direction + options.length) % options.length
                optionRefs.current[nextIndex]?.focus()
              } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault()
                const nextIndex = event.key === "Home" ? 0 : options.length - 1
                optionRefs.current[nextIndex]?.focus()
              }
            }}
          >
            {options.map((option, index) => (
              <button
                key={option.value}
                ref={(element) => { optionRefs.current[index] = element }}
                type="button"
                role="menuitemradio"
                aria-checked={value === option.value}
                tabIndex={value === option.value ? 0 : -1}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
                className="option-menu__item"
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
