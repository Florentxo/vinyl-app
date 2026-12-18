import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import ArtistGridTile from "./ArtistGridTile"
import ArtistGroupRow from "./ArtistGroupRow"
import ArtistPage from "./ArtistPage"
import RecordCard from "./RecordCard"
import RecordGridCard from "./RecordGridCard"
import type { ViewMode } from "../hooks/useViewMode"
import { groupRecords, type GroupBy } from "../utils/recordGroups"
import { isDescendingSort, type SortOrder } from "../utils/recordSort"
import type { VinylRecord } from "../types/record"
import {
  COMPACT_COLUMNS,
  LIST_COLUMN_GAP,
  LIST_COLUMNS,
  LIST_HEADER_HEIGHT,
  LIST_ROW_PADDING_LEFT,
  LIST_ROW_PADDING_RIGHT,
} from "../utils/listLayout"
import { useRecordsStore } from "../store/recordsStore"
import { aboveTabBar } from "../../../shared/layoutMetrics"
import { colors } from "../../../theme"

interface RecordsListProps {
  items: VinylRecord[]
  viewMode: ViewMode
  groupBy: GroupBy
  gridSize: number
  isMobile: boolean
  loading: boolean
  hasError: boolean
  sortOrder: SortOrder
  sortKeyOf: (value: string) => string
  // Opens every artist's row in line views, e.g. while searching so matches are not hidden in a closed artist.
  expandAll: boolean
  onSortChange: (order: SortOrder) => void
  onEdit: (record: VinylRecord) => void
}

export default function RecordsList({ items, viewMode, groupBy, gridSize, isMobile, loading, hasError, sortOrder, sortKeyOf, expandAll, onSortChange, onEdit }: RecordsListProps) {
  const [openActionsId, setOpenActionsId] = useState<string | null>(null)
  const [expandedArtists, setExpandedArtists] = useState<Set<string>>(new Set())
  const [openArtistKey, setOpenArtistKey] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const savedScroll = useRef(0)
  const lastOpenedArtist = useRef<string | null>(null)
  const panelIdPrefix = useId()
  const selectedRecord = useRecordsStore((state) => state.selectedRecord)
  const setSelectedRecord = useRecordsStore((state) => state.setSelectedRecord)
  const deleteRecord = useRecordsStore((state) => state.deleteRecord)
  const toggleFavorite = useRecordsStore((state) => state.toggleFavorite)
  const changeStatus = useRecordsStore((state) => state.changeStatus)

  useEffect(() => {
    if (!openActionsId) return
    function closeActionsOnOutside(event: PointerEvent) {
      if (!(event.target instanceof Element) || event.target.closest("[data-record-actions-id]")?.getAttribute("data-record-actions-id") !== openActionsId) {
        setOpenActionsId(null)
      }
    }
    document.addEventListener("pointerdown", closeActionsOnOutside)
    return () => document.removeEventListener("pointerdown", closeActionsOnOutside)
  }, [openActionsId])

  const isGrid = viewMode === "grid"
  const isCompact = viewMode === "compact"
  const showColumnHeader = !isGrid && !isMobile && items.length > 0
  const grouped = groupBy !== "none"
  // Artists with several albums fold into one entry: an expandable row in line views, a pile of covers
  // in thumbnails that opens the artist's page.
  const foldArtists = groupBy === "artist"
  const foldedGrid = foldArtists && isGrid
  const foldedLines = foldArtists && !isGrid
  const groups = groupRecords(items, groupBy, sortKeyOf, isDescendingSort(sortOrder))
  // The page closes by itself when filters or deletions leave the artist with a single album.
  const openGroup = foldedGrid ? groups.find((group) => group.key === openArtistKey && group.items.length > 1) : undefined
  const artistPageOpen = Boolean(openGroup)

  // The page starts at the top; coming back restores the grid's scroll position and focuses the artist's tile.
  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    if (artistPageOpen) {
      container.scrollTop = 0
      return
    }
    container.scrollTop = savedScroll.current
    const tile = [...container.querySelectorAll<HTMLElement>("[data-artist-tile]")].find((element) => element.dataset.artistTile === lastOpenedArtist.current)
    tile?.focus({ preventScroll: true })
  }, [artistPageOpen])

  function openArtist(group: { key: string; label: string }) {
    savedScroll.current = containerRef.current?.scrollTop ?? 0
    lastOpenedArtist.current = group.label
    setOpenArtistKey(group.key)
  }

  function isExpanded(key: string) {
    return expandAll || expandedArtists.has(key)
  }

  function toggleArtist(key: string) {
    setExpandedArtists((current) => {
      const next = new Set(current)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  function columnHeader(label: string, ascending: SortOrder, descending: SortOrder) {
    const active = sortOrder === ascending || sortOrder === descending
    const Arrow = sortOrder === descending ? ChevronDown : ChevronUp
    return (
      <button
        key={label}
        type="button"
        onClick={() => onSortChange(sortOrder === ascending ? descending : ascending)}
        aria-label={`Sort by ${label}`}
        style={{ ...columnHeaderButtonStyle, color: active ? colors.accent : colors.textSecondary }}
      >
        {label}
        {active && <Arrow aria-hidden="true" size={14} />}
      </button>
    )
  }

  // `nested` albums are listed under their artist: a row in a line view, a card on the artist's page.
  function renderItem(item: VinylRecord, nested = false) {
    return isGrid ? (
      <RecordGridCard
        key={item.id}
        item={item}
        isSelected={selectedRecord?.id === item.id}
        onSelect={setSelectedRecord}
        onToggleFlag={() => toggleFavorite(item.id)}
        onMoveToCollection={() => changeStatus(item.id, "owned")}
        onEdit={onEdit}
        onDelete={(record) => deleteRecord(record.id)}
        hideArtist={nested}
      />
    ) : (
      <RecordCard
        key={item.id}
        item={item}
        showColumns={!isMobile}
        compact={isCompact}
        hideArtist={nested}
        onEdit={onEdit}
        actionsOpen={openActionsId === item.id}
        onActionsOpenChange={(open) => setOpenActionsId(open ? item.id : null)}
        isSelected={selectedRecord?.id === item.id}
        onSelect={setSelectedRecord}
        onToggleFlag={() => toggleFavorite(item.id)}
        onChangeStatus={(record, status) => changeStatus(record.id, status)}
        onDelete={(record) => deleteRecord(record.id)}
      />
    )
  }

  return (
    <div ref={containerRef} style={{ ...containerStyle, paddingBottom: isMobile ? aboveTabBar(15) : "0", ...(isGrid ? {} : { maxWidth: "1400px" }) }}>
      {showColumnHeader && (
        <div role="row" style={{ ...listHeaderStyle, gridTemplateColumns: isCompact ? COMPACT_COLUMNS : LIST_COLUMNS }}>
          {isCompact ? (
            <>
              {columnHeader("Artist", "artist", "artist-desc")}
              {columnHeader("Album", "album", "album-desc")}
            </>
          ) : (
            <>
              <span />
              <span style={{ display: "flex", gap: "14px" }}>
                {columnHeader("Artist", "artist", "artist-desc")}
                {columnHeader("Album", "album", "album-desc")}
              </span>
            </>
          )}
          {columnHeader("Year", "year-newest", "year-oldest")}
          {columnHeader("Genre", "genre", "genre-desc")}
        </div>
      )}
      {loading && <p style={emptyStateStyle}>Loading your records...</p>}
      {!loading && items.length === 0 && !hasError && (
        <p style={emptyStateStyle}>No records found.</p>
      )}
      {foldedGrid && openGroup && (
        <ArtistPage
          artist={openGroup.label}
          items={openGroup.items}
          gridSize={gridSize}
          onBack={() => setOpenArtistKey(null)}
          escapeEnabled={!selectedRecord}
          renderAlbum={(item) => renderItem(item, true)}
        />
      )}
      {foldedGrid && !openGroup && (
        <div style={{ ...gridStyle, gridTemplateColumns: `repeat(auto-fill, minmax(${gridSize}px, 1fr))`, paddingTop: "4px" }}>
          {groups.map((group) => group.items.length === 1
            ? renderItem(group.items[0])
            : <ArtistGridTile
                key={group.key}
                artist={group.label}
                items={group.items}
                selectedId={selectedRecord?.id}
                onSelect={setSelectedRecord}
                onOpen={() => openArtist(group)}
                onToggleFlag={(record) => toggleFavorite(record.id)}
                onEdit={onEdit}
                onDelete={(record) => deleteRecord(record.id)}
              />)}
        </div>
      )}
      {foldedLines && groups.map((group, index) => {
        if (group.items.length === 1) return renderItem(group.items[0])
        const expanded = isExpanded(group.key)
        const panelId = `${panelIdPrefix}-artist-${index}`
        return (
          <div key={group.key} style={{ flexShrink: 0 }}>
            <ArtistGroupRow
              artist={group.label}
              items={group.items}
              expanded={expanded}
              onToggle={() => toggleArtist(group.key)}
              panelId={panelId}
              compact={isCompact}
              showColumns={!isMobile}
            />
            {expanded && (
              <div id={panelId} role="group" aria-label={`Albums by ${group.label}`} style={nestedAlbumsStyle}>
                {group.items.map((item) => renderItem(item, true))}
              </div>
            )}
          </div>
        )
      })}
      {!foldArtists && groups.map((group) => (
        // The section bounds the sticky heading to its own records.
        <section key={group.key} style={{ flexShrink: 0, ...(isGrid && grouped ? { marginBottom: "14px" } : {}) }}>
          {grouped && (
            <h2 style={{ ...groupHeadingStyle, ...(isGrid ? gridHeadingStyle : {}), top: showColumnHeader ? `${LIST_HEADER_HEIGHT}px` : 0 }}>
              {group.label}
              <span style={{ color: colors.textSecondary, fontWeight: "normal" }}>{group.items.length}</span>
            </h2>
          )}
          {isGrid ? <div style={{ ...gridStyle, gridTemplateColumns: `repeat(auto-fill, minmax(${gridSize}px, 1fr))`, ...(grouped ? { paddingTop: "14px" } : {}) }}>{group.items.map((item) => renderItem(item))}</div> : group.items.map((item) => renderItem(item))}
        </section>
      ))}
    </div>
  )
}

const containerStyle = {
  display: "flex",
  flexDirection: "column" as const,
  overflowY: "auto" as const,
  flex: 1,
}

const gridStyle = {
  display: "grid",
  gap: "18px 14px",
}

// Albums of an opened artist are indented under a thin rule.
const nestedAlbumsStyle = {
  marginLeft: "24px",
  borderLeft: `2px solid ${colors.border}`,
}

const listHeaderStyle = {
  position: "sticky" as const,
  top: 0,
  zIndex: 5,
  display: "grid",
  height: `${LIST_HEADER_HEIGHT}px`,
  boxSizing: "border-box" as const,
  columnGap: `${LIST_COLUMN_GAP}px`,
  alignItems: "center",
  padding: `0 ${LIST_ROW_PADDING_RIGHT}px 0 ${LIST_ROW_PADDING_LEFT}px`,
  background: colors.bg,
  borderBottom: `1px solid ${colors.borderStrong}`,
  flexShrink: 0,
}

const columnHeaderButtonStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "3px",
  padding: "4px 0",
  border: "none",
  background: "transparent",
  fontSize: "12px",
  letterSpacing: "0.5px",
  textTransform: "uppercase" as const,
  cursor: "pointer",
  justifySelf: "start",
}

const groupHeadingStyle = {
  position: "sticky" as const,
  zIndex: 4,
  display: "flex",
  alignItems: "baseline",
  gap: "8px",
  margin: 0,
  padding: "10px 12px 6px",
  background: colors.bg,
  color: colors.textPrimary,
  fontSize: "15px",
  borderBottom: `1px solid ${colors.border}`,
}

const gridHeadingStyle = {
  // Cards start at the container edge, so the heading must too.
  padding: "12px 0 6px",
}

const emptyStateStyle = {
  color: colors.textTertiary,
  fontSize: "14px",
  textAlign: "center" as const,
  padding: "24px 12px",
}
