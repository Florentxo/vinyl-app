import { useCallback, useRef, useState } from "react"
import { ChevronRight, ListFilter } from "lucide-react"

import GenreFilterDrawer from "./GenreFilterDrawer"
import DecadeScroller from "./DecadeScroller"
import type { RecordFilters } from "../hooks/useRecordFilters"
import { useOutsidePointer } from "../../../shared/hooks/useOutsidePointer"
import { colors } from "../../../theme"
import { floatingPanelStyle } from "./viewStyles"
import "./toolbar.css"

interface FilterControlProps {
  filters: RecordFilters
}

export default function FilterControl({ filters }: FilterControlProps) {
  const [open, setOpen] = useState(false)
  const [genreDrawerOpen, setGenreDrawerOpen] = useState(false)
  const closeGenreDrawer = useCallback(() => setGenreDrawerOpen(false), [])
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useOutsidePointer(open, [triggerRef, panelRef], () => {
    setOpen(false)
    setGenreDrawerOpen(false)
  })

  const resultCount = filters.filteredItems.length

  function yearInput(label: string, value: string, onChange: (value: string) => void) {
    return (
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        style={yearInputStyle}
      />
    )
  }

  return (
    <div style={{ position: "relative", flex: "0 0 auto" }}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Filter records"
        aria-expanded={open}
        aria-controls={open ? "record-filter" : undefined}
        onClick={() => { setOpen((current) => !current); setGenreDrawerOpen(false) }}
        className={open || filters.anyFilterActive ? "icon-button icon-button--active" : "icon-button"}
      >
        <ListFilter aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
      {open && (
        <div ref={panelRef} id="record-filter" role="group" aria-label="Filter by year and genre" style={panelStyle}>
          <div style={{ display: "flex", gap: "6px" }}>
            {yearInput("Year", filters.yearExact, filters.setExactYear)}
            {yearInput("From", filters.yearFrom, filters.setFromYear)}
            {yearInput("To", filters.yearTo, filters.setToYear)}
          </div>
          {filters.decades.length > 0 && (
            <DecadeScroller>
              {filters.decades.map((decade) => {
                const active = !filters.yearExact && filters.yearFrom === String(decade) && filters.yearTo === String(decade + 9)
                return (
                  <button
                    key={decade}
                    type="button"
                    aria-pressed={active}
                    onClick={() => filters.toggleDecade(decade)}
                    style={{ ...chipStyle, padding: "3px 8px", fontSize: "12px", flexShrink: 0, whiteSpace: "nowrap", background: active ? colors.accentBg : "transparent", color: active ? colors.accent : colors.textPrimary }}
                  >
                    {decade}s
                  </button>
                )
              })}
            </DecadeScroller>
          )}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setGenreDrawerOpen(true)}
            style={genreRowStyle}
          >
            <span style={{ color: colors.textPrimary }}>Genre / Style</span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px", color: filters.genreFilter.length ? colors.accent : colors.textSecondary, minWidth: 0 }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{filters.genreSummary}</span>
              <ChevronRight size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
            </span>
          </button>
          {genreDrawerOpen && (
            <GenreFilterDrawer
              options={filters.genreOptions}
              selected={filters.genreFilter}
              resultCount={resultCount}
              onToggle={filters.toggleGenre}
              onClear={filters.clearGenres}
              onClose={closeGenreDrawer}
            />
          )}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: colors.textSecondary, fontSize: "13px" }}>
            <span>{resultCount} vinyl{resultCount !== 1 ? "s" : ""}</span>
            <button
              type="button"
              disabled={!filters.anyFilterActive}
              onClick={filters.resetFilters}
              style={{ ...chipStyle, opacity: filters.anyFilterActive ? 1 : 0.4, color: filters.anyFilterActive ? colors.accent : colors.textPrimary, borderColor: filters.anyFilterActive ? colors.accent : undefined }}
            >
              Clear filters
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const panelStyle = {
  ...floatingPanelStyle,
  width: "min(300px, calc(100vw - 60px))",
  display: "flex",
  flexDirection: "column" as const,
  gap: "12px",
  padding: "14px",
  maxHeight: "70vh",
  overflowY: "auto" as const,
}

const yearInputStyle = {
  flex: 1,
  minWidth: 0,
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "8px",
  borderRadius: "8px",
  border: `1px solid ${colors.border}`,
  background: colors.bg,
  color: colors.textPrimary,
  fontSize: "16px",
  outline: "none",
}

const chipStyle = {
  padding: "6px 10px",
  borderRadius: "14px",
  border: `1px solid ${colors.border}`,
  fontSize: "13px",
  cursor: "pointer",
}

const genreRowStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "8px",
  width: "100%",
  padding: "10px",
  borderRadius: "8px",
  border: `1px solid ${colors.border}`,
  background: colors.bg,
  fontSize: "14px",
  cursor: "pointer",
}
