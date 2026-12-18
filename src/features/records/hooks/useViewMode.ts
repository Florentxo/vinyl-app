import { usePersistedChoice } from "../../../shared/hooks/usePersistedChoice"

export const VIEW_MODES = ["list", "compact", "grid"] as const
export type ViewMode = (typeof VIEW_MODES)[number]

export function useViewMode() {
  return usePersistedChoice<ViewMode>("vinyl-view-mode", VIEW_MODES, "list")
}
