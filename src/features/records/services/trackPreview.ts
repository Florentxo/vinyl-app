import { useSyncExternalStore } from "react"
import { findPreviewUrl } from "./previewSources"
import { previewKey } from "../utils/preview"
import type { PreviewQuery } from "../utils/preview"

export type PreviewStatus = "idle" | "loading" | "playing" | "unavailable" | "error"

interface PlayerState {
  key: string | null
  status: "loading" | "playing" | null
}

// Lets the browser accept a later, asynchronous play(): iOS only allows it once the element was started by a tap.
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="

let audio: HTMLAudioElement | null = null
let state: PlayerState = { key: null, status: null }
let requestId = 0
const unavailable = new Set<string>()
const failed = new Set<string>()
const listeners = new Set<() => void>()

function setState(next: PlayerState) {
  state = next
  listeners.forEach((listener) => listener())
}

function getAudio() {
  if (!audio) {
    audio = new Audio()
    audio.preload = "none"
    const playingPreview = () => audio?.getAttribute("src") !== SILENT_WAV
    audio.addEventListener("ended", () => {
      if (playingPreview()) setState({ key: null, status: null })
    })
    audio.addEventListener("error", () => {
      if (playingPreview() && state.status === "playing") setState({ key: null, status: null })
    })
  }
  return audio
}

export function stopTrackPreview(key?: string) {
  if (key !== undefined && state.key !== key) return
  requestId++
  audio?.pause()
  setState({ key: null, status: null })
}

export async function toggleTrackPreview(query: PreviewQuery) {
  const key = previewKey(query)
  if (state.key === key) {
    stopTrackPreview()
    return
  }

  const player = getAudio()
  player.pause()
  player.src = SILENT_WAV
  void player.play().catch(() => {})

  const id = ++requestId
  failed.delete(key)
  setState({ key, status: "loading" })
  try {
    const url = await findPreviewUrl(query)
    if (id !== requestId) return
    if (!url) {
      unavailable.add(key)
      setState({ key: null, status: null })
      return
    }
    player.src = url
    await player.play()
    if (id !== requestId) return
    setState({ key, status: "playing" })
  } catch {
    if (id !== requestId) return
    failed.add(key)
    setState({ key: null, status: null })
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useTrackPreview(query: PreviewQuery): PreviewStatus {
  const key = previewKey(query)
  const current = useSyncExternalStore(subscribe, () => state)
  if (current.key === key && current.status) return current.status
  if (unavailable.has(key)) return "unavailable"
  return failed.has(key) ? "error" : "idle"
}
