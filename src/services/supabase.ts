import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Captured before the client or the router rewrites the URL, so a failed email link can be explained on the login page.
function readAuthUrlError(): string {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""))
  const query = new URLSearchParams(window.location.search)
  const description = params.get("error_description") ?? query.get("error_description")
  const code = params.get("error_code") ?? query.get("error_code")
  if (!description && !code) return ""
  if (code === "otp_expired") return "This confirmation link is invalid or has expired. Sign in, or sign up again to receive a new one."
  return description?.replace(/\+/g, " ") ?? "The email link could not be verified."
}

export const authUrlError = readAuthUrlError()

export const supabase = createClient(supabaseUrl, supabaseAnonKey)