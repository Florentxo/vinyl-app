import { useRecordsStore } from "../store/recordsStore"
import type { ViewType } from "../utils/recordFilters"
import type { VinylRecord } from "../types/record"

// Adds a record to the current view, or moves it out of the wishlist when it is already there.
export function useAddRecord(type: ViewType) {
  const records = useRecordsStore((state) => state.records)
  const addRecord = useRecordsStore((state) => state.addRecord)
  const changeStatus = useRecordsStore((state) => state.changeStatus)

  return async function addOrMove(record: Omit<VinylRecord, "id" | "favorite" | "status">) {
    const existing = records.find(
      (r) =>
        r.artist.toLowerCase().trim() === record.artist.toLowerCase().trim() &&
        r.album.toLowerCase().trim() === record.album.toLowerCase().trim()
    )
    if (existing && existing.status === "wishlist" && type === "collection") {
      return changeStatus(existing.id, "owned")
    }
    return addRecord({
      ...record,
      favorite: false,
      status: type === "wishlist" ? "wishlist" : "owned",
    })
  }
}
