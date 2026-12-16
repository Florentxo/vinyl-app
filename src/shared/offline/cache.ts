import type { User } from "@supabase/supabase-js"
import type { VinylRecord } from "../../features/records/types/record"

const RECORDS_KEY = "vinylapp.offline.records"
const USER_KEY = "vinylapp.offline.user"

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">

interface CachedRecords {
  userId: string
  records: VinylRecord[]
}

type CachedUser = Pick<User, "id" | "email">

function defaultStore(): Store | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

function read<T>(key: string, store: Store | null): T | null {
  try {
    const raw = store?.getItem(key)
    return raw ? JSON.parse(raw) as T : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown, store: Store | null) {
  try {
    store?.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be full or disabled; the app still works online.
  }
}

export function cacheRecords(userId: string, records: VinylRecord[], store: Store | null = defaultStore()) {
  write(RECORDS_KEY, { userId, records } satisfies CachedRecords, store)
}

export function getCachedRecords(userId: string, store: Store | null = defaultStore()): VinylRecord[] | null {
  const cached = read<CachedRecords>(RECORDS_KEY, store)
  return cached && cached.userId === userId && Array.isArray(cached.records) ? cached.records : null
}

export function cacheUser(user: User, store: Store | null = defaultStore()) {
  write(USER_KEY, { id: user.id, email: user.email } satisfies CachedUser, store)
}

// Only used to open the app offline, when the session cannot be validated or refreshed.
export function getCachedUser(store: Store | null = defaultStore()): User | null {
  const cached = read<CachedUser>(USER_KEY, store)
  return cached?.id ? cached as User : null
}

export function clearOfflineCache(store: Store | null = defaultStore()) {
  try {
    store?.removeItem(RECORDS_KEY)
    store?.removeItem(USER_KEY)
  } catch {
    // Nothing to clear.
  }
}

export function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false
}

export function isNetworkFailure(error: unknown) {
  if (isOffline()) return true
  if (error instanceof TypeError) return true
  const message = typeof error === "object" && error !== null && "message" in error ? String(error.message) : ""
  return /failed to fetch|network|load failed|offline/i.test(message)
}
