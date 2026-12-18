import { create } from "zustand"
import { supabase } from "../../../services/supabase"
import type { User } from "@supabase/supabase-js"
import { cacheUser, clearOfflineCache, getCachedUser, isOffline } from "../../../shared/offline/cache"

interface AuthStore {
  user: User | null
  loading: boolean
  fetchUser: () => Promise<void>
  setUser: (user: User | null) => void
  signUp: (email: string, password: string) => Promise<string | null>
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,

  fetchUser: async () => {
    const { data, error } = await supabase.auth.getSession()
    let user = data.session?.user ?? null
    // Offline, the session cannot be refreshed: fall back to the last known user to open the saved collection.
    if (!user && (error || isOffline())) user = getCachedUser()
    else if (user) cacheUser(user)
    set({ user, loading: false })
  },

  setUser: (user) => set({ user }),

  signUp: async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
    if (error) return error.message
    // For an address that is already registered Supabase answers success without sending any mail.
    if (data.user && data.user.identities?.length === 0) return "An account already exists with this email. Sign in instead."
    return null
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return error.message
    cacheUser(data.user)
    set({ user: data.user })
    return null
  },

  signOut: async () => {
    clearOfflineCache()
    await supabase.auth.signOut()
    set({ user: null })
  },
}))