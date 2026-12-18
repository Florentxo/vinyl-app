import { useState } from "react"

import { buildGenreOptions, recordGenreKeys } from "../utils/genres"
import { getDecades, isInView, isYearFilterActive, matchesSearchText, matchesYear, type ViewType } from "../utils/recordFilters"
import type { VinylRecord } from "../types/record"

export type RecordFilters = ReturnType<typeof useRecordFilters>

export function useRecordFilters(records: VinylRecord[], type: ViewType) {
  const [search, setSearch] = useState("")
  const [yearExact, setYearExact] = useState("")
  const [yearFrom, setYearFrom] = useState("")
  const [yearTo, setYearTo] = useState("")
  const [genreFilter, setGenreFilter] = useState<string[]>([])

  const yearFilter = { exact: yearExact, from: yearFrom, to: yearTo }
  const anyFilterActive = isYearFilterActive(yearFilter) || genreFilter.length > 0
  const decades = getDecades(records)

  // Counts reflect what the list would show, so only the genre filter itself is left out.
  const countableRecords = records.filter((item) => isInView(item, type) && matchesSearchText(item, search) && matchesYear(item, yearFilter))
  const genreOptions = (() => {
    const options = buildGenreOptions(countableRecords.map((record) => record.genre))
    const missing = buildGenreOptions(records.map((record) => record.genre))
      .filter((option) => genreFilter.includes(option.key) && !options.some((current) => current.key === option.key))
      .map((option) => ({ ...option, count: 0 }))
    return [...options, ...missing].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }))
  })()
  const genreSummary = genreFilter.length === 0
    ? "All"
    : genreFilter.length <= 2
      ? genreFilter.map((key) => genreOptions.find((option) => option.key === key)?.label ?? key).join(", ")
      : `${genreFilter.length} selected`
  const filteredItems = countableRecords
    .filter((item) => genreFilter.length === 0 || recordGenreKeys(item.genre).some((key) => genreFilter.includes(key)))

  return {
    search,
    setSearch,
    yearExact,
    yearFrom,
    yearTo,
    genreFilter,
    anyFilterActive,
    decades,
    genreOptions,
    genreSummary,
    filteredItems,
    setExactYear: (value: string) => { setYearExact(value); setYearFrom(""); setYearTo("") },
    setFromYear: (value: string) => { setYearFrom(value); setYearExact("") },
    setToYear: (value: string) => { setYearTo(value); setYearExact("") },
    toggleDecade: (decade: number) => {
      if (!yearExact && yearFrom === String(decade) && yearTo === String(decade + 9)) {
        setYearFrom("")
        setYearTo("")
      } else {
        setYearExact("")
        setYearFrom(String(decade))
        setYearTo(String(decade + 9))
      }
    },
    toggleGenre: (key: string) => setGenreFilter((current) => current.includes(key) ? current.filter((value) => value !== key) : [...current, key]),
    clearGenres: () => setGenreFilter([]),
    resetFilters: () => {
      setYearExact("")
      setYearFrom("")
      setYearTo("")
      setGenreFilter([])
    },
  }
}
