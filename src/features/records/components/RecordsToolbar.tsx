import { ArrowDownWideNarrow, Layers } from "lucide-react"

import SearchControl from "./SearchControl"
import FilterControl from "./FilterControl"
import GridSizeSlider from "./GridSizeSlider"
import OptionMenu from "./OptionMenu"
import ViewModeToggle from "./ViewModeToggle"
import type { RecordFilters } from "../hooks/useRecordFilters"
import type { ViewMode } from "../hooks/useViewMode"
import { groupOptions, type GroupBy } from "../utils/recordGroups"
import { sortOptions, type SortOrder } from "../utils/recordSort"
import { colors } from "../../../theme"

interface RecordsToolbarProps {
  filters: RecordFilters
  sortOrder: SortOrder
  onSortChange: (order: SortOrder) => void
  groupBy: GroupBy
  onGroupByChange: (groupBy: GroupBy) => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  gridSize: number
  onGridSizeChange: (size: number) => void
}

export default function RecordsToolbar({ filters, sortOrder, onSortChange, groupBy, onGroupByChange, viewMode, onViewModeChange, gridSize, onGridSizeChange }: RecordsToolbarProps) {
  return (
    <div style={toolbarStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
        <SearchControl value={filters.search} onChange={filters.setSearch} />
        <FilterControl filters={filters} />
        <OptionMenu
          label="Sort records"
          icon={<ArrowDownWideNarrow aria-hidden="true" size={18} strokeWidth={1.8} />}
          options={sortOptions}
          value={sortOrder}
          onChange={onSortChange}
        />
        <OptionMenu
          label="Group records"
          icon={<Layers aria-hidden="true" size={18} strokeWidth={1.8} />}
          options={groupOptions}
          value={groupBy}
          onChange={onGroupByChange}
          highlighted={groupBy !== "none"}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginLeft: "auto", minWidth: 0 }}>
        {viewMode === "grid" && <GridSizeSlider value={gridSize} onChange={onGridSizeChange} />}
        <ViewModeToggle viewMode={viewMode} onChange={onViewModeChange} />
      </div>
    </div>
  )
}

const toolbarStyle = {
  display: "flex",
  flexWrap: "wrap" as const,
  alignItems: "center",
  gap: "4px 12px",
  width: "100%",
  minWidth: 0,
  marginTop: "10px",
  paddingTop: "8px",
  borderTop: `1px solid ${colors.border}`,
}
