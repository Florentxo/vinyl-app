import { useState } from "react"

import RecordsToolbar from "../components/RecordsToolbar"
import RecordsList from "../components/RecordsList"
import AddActions from "../components/AddActions"
import AddVinylDialog, { type AddVinylPrefill } from "../components/AddVinylDialog"
import MobileDetailsSheet from "../components/MobileDetailsSheet"
import RecordPhotosDialog from "../components/RecordPhotosDialog"
import ScanDialog from "../components/ScanDialog"
import { useAddRecord } from "../hooks/useAddRecord"
import { useGridSize } from "../hooks/useGridSize"
import { useGroupBy } from "../hooks/useGroupBy"
import { useRecordFilters } from "../hooks/useRecordFilters"
import { useSortKey } from "../hooks/useSortKey"
import { useViewMode } from "../hooks/useViewMode"
import { sortRecords, type SortOrder } from "../utils/recordSort"
import type { ViewType } from "../utils/recordFilters"

import { useRecordsStore } from "../store/recordsStore"
import { useIsMobile } from "../../../shared/hooks/useIsMobile"
import { colors } from "../../../theme"

interface GenericViewProps {
  title: string
  type: ViewType
}

export default function GenericView({ title, type }: GenericViewProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("artist")
  const [viewMode, changeViewMode] = useViewMode()
  const [groupBy, changeGroupBy] = useGroupBy()
  const [gridSize, changeGridSize] = useGridSize()
  const [addOpen, setAddOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [prefill, setPrefill] = useState<AddVinylPrefill | null>(null)
  const [editId, setEditId] = useState<string | null>(null)

  const isMobile = useIsMobile()

  const records = useRecordsStore((state) => state.records)
  const recordsLoading = useRecordsStore((state) => state.loading)
  const recordsError = useRecordsStore((state) => state.error)
  const selectedRecord = useRecordsStore((state) => state.selectedRecord)
  const setSelectedRecord = useRecordsStore((state) => state.setSelectedRecord)
  const clearError = useRecordsStore((state) => state.clearError)
  const deleteRecord = useRecordsStore((state) => state.deleteRecord)

  const addOrMove = useAddRecord(type)
  const filters = useRecordFilters(records, type)
  const sortKeyOf = useSortKey(records.flatMap((record) => [record.artist, record.album]))
  const filteredItems = sortRecords(filters.filteredItems, sortOrder, sortKeyOf)
  const editRecord = records.find((record) => record.id === editId) ?? null
  const canAdd = type !== "favorites"

  function openAddDialog() {
    setPrefill(null)
    setAddOpen(true)
  }

  async function deleteSelected() {
    if (!selectedRecord) return
    if (!window.confirm(`Delete "${selectedRecord.album}" from your records?`)) return
    await deleteRecord(selectedRecord.id)
  }

  return (
    <div
      style={{ ...mainStyle, display: "flex", flexDirection: "column" }}
      onClick={() => setSelectedRecord(null)}
    >
      <div style={{ position: "sticky", top: 0, background: colors.bg, zIndex: 10, paddingBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "12px", marginBottom: "16px" }}>
          <h1 style={titleStyle}>{title}</h1>
          <span style={{ color: colors.textSecondary, fontSize: "16px" }}>
            {filteredItems.length} vinyl{filteredItems.length !== 1 ? "s" : ""}
          </span>
          {canAdd && !isMobile && <AddActions variant="header" onScan={() => setScanOpen(true)} onAdd={openAddDialog} />}
        </div>

        <RecordsToolbar
          filters={filters}
          sortOrder={sortOrder}
          onSortChange={setSortOrder}
          groupBy={groupBy}
          onGroupByChange={changeGroupBy}
          viewMode={viewMode}
          onViewModeChange={changeViewMode}
          gridSize={gridSize}
          onGridSizeChange={changeGridSize}
        />
      </div>

      {recordsError && (
        <div role="alert" style={errorBannerStyle}>
          <span>{recordsError}</span>
          <button type="button" onClick={clearError} style={dismissButtonStyle}>Dismiss</button>
        </div>
      )}

      <RecordsList
        items={filteredItems}
        viewMode={viewMode}
        groupBy={groupBy}
        gridSize={gridSize}
        isMobile={isMobile}
        loading={recordsLoading}
        hasError={Boolean(recordsError)}
        sortOrder={sortOrder}
        sortKeyOf={sortKeyOf}
        expandAll={filters.search.trim() !== ""}
        onSortChange={setSortOrder}
        onEdit={(record) => setEditId(record.id)}
      />

      {canAdd && isMobile && <AddActions variant="floating" onScan={() => setScanOpen(true)} onAdd={openAddDialog} />}

      {selectedRecord && isMobile && (
        <MobileDetailsSheet
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onEditCover={(record) => setEditId(record.id)}
          onDelete={deleteSelected}
        />
      )}

      {editRecord && (
        <RecordPhotosDialog key={editRecord.id} record={editRecord} onClose={() => setEditId(null)} />
      )}

      {scanOpen && (
        <ScanDialog
          onClose={() => setScanOpen(false)}
          onIdentified={(result) => {
            setScanOpen(false)
            setPrefill(result)
            setAddOpen(true)
          }}
        />
      )}

      {addOpen && (
        <AddVinylDialog
          isMobile={isMobile}
          prefill={prefill}
          onClose={() => setAddOpen(false)}
          onAdd={addOrMove}
        />
      )}
    </div>
  )
}

const mainStyle = {
  flex: 1,
  width: "100%",
  minWidth: 0,
  background: colors.bg,
  padding: "30px",
  overflowX: "hidden" as const,
  boxSizing: "border-box" as const,
  position: "relative" as const,
}

const titleStyle = {
  color: colors.textPrimary,
  fontSize: "30px",
  margin: 0,
}

const errorBannerStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
  padding: "10px 12px",
  marginBottom: "12px",
  borderRadius: "8px",
  background: colors.card,
  color: colors.danger,
  fontSize: "13px",
}

const dismissButtonStyle = {
  border: "none",
  background: "transparent",
  color: colors.textMuted,
  cursor: "pointer",
  flexShrink: 0,
}
