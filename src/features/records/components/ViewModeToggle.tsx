import { LayoutGrid, List, Rows3 } from "lucide-react"

import type { ViewMode } from "../hooks/useViewMode"
import "./toolbar.css"

interface ViewModeToggleProps {
  viewMode: ViewMode
  onChange: (mode: ViewMode) => void
}

const modes = [["list", List, "List view"], ["compact", Rows3, "Compact view"], ["grid", LayoutGrid, "Grid view"]] as const

export default function ViewModeToggle({ viewMode, onChange }: ViewModeToggleProps) {
  return (
    <div role="group" aria-label="Display mode" className="view-toggle">
      {modes.map(([mode, Icon, label]) => (
        <button
          key={mode}
          type="button"
          aria-label={label}
          aria-pressed={viewMode === mode}
          onClick={() => onChange(mode)}
          className="icon-button"
        >
          <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
      ))}
    </div>
  )
}
