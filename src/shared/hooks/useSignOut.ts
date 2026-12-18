import { useNavigate } from "react-router-dom"

import { useAuthStore } from "../../features/auth/store/authStore"

export function useSignOut() {
  const signOut = useAuthStore((state) => state.signOut)
  const navigate = useNavigate()

  return async function handleSignOut() {
    await signOut()
    navigate("/login")
  }
}
