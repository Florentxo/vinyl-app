// Supabase Edge Function (Deno). Finds 30 second track previews on Deezer, whose API cannot be called from a browser.
// No secret is needed. Only signed-in users can call it.
import { createClient } from "npm:@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const MAX_TEXT_LENGTH = 200
const DEEZER_TIMEOUT_MS = 6_000

interface DeezerTrack {
  title?: string
  preview?: string
  artist?: { name?: string }
  album?: { title?: string }
}

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } })
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
  if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405)

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: request.headers.get("Authorization") ?? "" } },
  })
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return reply({ error: "Sign in to listen to previews." }, 401)

  let artist = ""
  let title = ""
  try {
    const body = await request.json()
    artist = typeof body.artist === "string" ? body.artist.trim() : ""
    title = typeof body.title === "string" ? body.title.trim() : ""
  } catch {
    return reply({ error: "Invalid request." }, 400)
  }
  if (!artist || !title || artist.length > MAX_TEXT_LENGTH || title.length > MAX_TEXT_LENGTH) {
    return reply({ error: "Provide an artist and a title." }, 400)
  }

  try {
    const url = new URL("https://api.deezer.com/search")
    url.searchParams.set("q", `${artist} ${title}`)
    url.searchParams.set("limit", "15")
    const response = await fetch(url, { signal: AbortSignal.timeout(DEEZER_TIMEOUT_MS) })
    if (!response.ok) return reply({ error: "Deezer did not answer." }, 502)
    const found = await response.json() as { data?: DeezerTrack[] }
    const results = (found.data ?? [])
      .filter((track) => track.preview)
      .map((track) => ({
        artistName: track.artist?.name,
        trackName: track.title,
        collectionName: track.album?.title,
        previewUrl: track.preview,
      }))
    return reply({ results })
  } catch {
    return reply({ error: "Deezer did not answer in time." }, 504)
  }
})
