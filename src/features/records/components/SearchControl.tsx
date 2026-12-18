import { useRef, useState } from "react"
import { Search } from "lucide-react"

import SearchBar from "./SearchBar"
import { useOutsidePointer } from "../../../shared/hooks/useOutsidePointer"
import { floatingPanelStyle } from "./viewStyles"
import "./toolbar.css"

interface SearchControlProps {
  value: string
  onChange: (value: string) => void
}

export default function SearchControl({ value, onChange }: SearchControlProps) {
  const [open, setOpen] = useState(false)
  const controlRef = useRef<HTMLDivElement>(null)

  useOutsidePointer(open, [controlRef], () => setOpen(false))

  return (
    <div ref={controlRef} style={{ position: "relative", flex: "0 0 auto" }}>
      <button
        type="button"
        aria-label="Search in collection"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={open || value ? "icon-button icon-button--active" : "icon-button"}
      >
        <Search aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
      {open && (
        <div style={panelStyle}>
          <SearchBar compact autoFocus value={value} onChange={onChange} onEscape={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

const panelStyle = {
  ...floatingPanelStyle,
  width: "min(320px, calc(100vw - 60px))",
  padding: "10px",
}
