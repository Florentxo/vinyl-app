import { GRID_SIZE } from "../hooks/useGridSize"
import { colors } from "../../../theme"

interface GridSizeSliderProps {
  value: number
  onChange: (value: number) => void
}

export default function GridSizeSlider({ value, onChange }: GridSizeSliderProps) {
  return (
    <input
      type="range"
      aria-label="Thumbnail size"
      title="Thumbnail size"
      min={GRID_SIZE.min}
      max={GRID_SIZE.max}
      step={GRID_SIZE.step}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      style={{ width: "96px", flexShrink: 1, minWidth: "56px", accentColor: colors.accent, cursor: "pointer" }}
    />
  )
}
