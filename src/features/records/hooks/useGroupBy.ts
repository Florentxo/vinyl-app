import { usePersistedChoice } from "../../../shared/hooks/usePersistedChoice"
import { GROUP_BY_VALUES, type GroupBy } from "../utils/recordGroups"

export function useGroupBy() {
  return usePersistedChoice<GroupBy>("vinyl-group-by", GROUP_BY_VALUES, "none")
}
