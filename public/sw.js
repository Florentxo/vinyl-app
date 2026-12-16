const VERSION = "v1"
const SHELL_CACHE = `shell-${VERSION}`
const ASSETS_CACHE = `assets-${VERSION}`
const IMAGES_CACHE = `images-${VERSION}`
const API_CACHE = `discogs-${VERSION}`
const ALL_CACHES = [SHELL_CACHE, ASSETS_CACHE, IMAGES_CACHE, API_CACHE]

const SHELL_URLS = ["/index.html", "/manifest.json", "/icon-192x192.png", "/icon-512x512.png"]
const MAX_IMAGES = 600
const MAX_API = 300
const NAVIGATION_TIMEOUT_MS = 4000

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => !ALL_CACHES.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith(networkFirst(request, SHELL_CACHE, { key: "/index.html", timeoutMs: NAVIGATION_TIMEOUT_MS }))
    } else if (url.pathname.startsWith("/assets/")) {
      event.respondWith(cacheFirst(request, ASSETS_CACHE))
    } else if (SHELL_URLS.includes(url.pathname)) {
      event.respondWith(staleWhileRevalidate(request, SHELL_CACHE))
    }
    return
  }

  if (url.hostname === "api.discogs.com" && /^\/(releases|masters)\/\d+$/.test(url.pathname)) {
    event.respondWith(networkFirst(request, API_CACHE, { key: stripToken(url), max: MAX_API }))
  } else if (request.destination === "image") {
    const key = imageKey(url)
    // Signed URLs of user photos change on every session and the file behind a path can be replaced.
    const strategy = key === url.href ? cacheFirst : staleWhileRevalidate
    event.respondWith(strategy(request, IMAGES_CACHE, { key, max: MAX_IMAGES, fetcher: fetchImage }))
  }
})

function stripToken(url) {
  const clean = new URL(url.href)
  clean.searchParams.delete("token")
  return clean.href
}

function imageKey(url) {
  if (!url.pathname.includes("/storage/v1/object/sign/")) return url.href
  return url.origin + url.pathname
}

function cacheable(response) {
  return response && (response.ok || response.type === "opaque")
}

async function store(cacheName, key, response, max) {
  const cache = await caches.open(cacheName)
  await cache.put(key, response)
  if (!max) return
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((old) => cache.delete(old)))
}

// Prefer a CORS request so the cached response is not opaque, which counts for much more storage.
async function fetchImage(request) {
  try {
    return await fetch(new Request(request, { mode: "cors", credentials: "omit" }))
  } catch {
    return fetch(request)
  }
}

async function cacheFirst(request, cacheName, { key = request, max, fetcher = fetch } = {}) {
  const cached = await (await caches.open(cacheName)).match(key)
  if (cached) return cached
  const response = await fetcher(request)
  if (cacheable(response)) await store(cacheName, key, response.clone(), max)
  return response
}

async function staleWhileRevalidate(request, cacheName, { key = request, max, fetcher = fetch } = {}) {
  const cached = await (await caches.open(cacheName)).match(key)
  const update = fetcher(request).then(async (response) => {
    if (cacheable(response)) await store(cacheName, key, response.clone(), max)
    return response
  })
  if (cached) {
    update.catch(() => {})
    return cached
  }
  return update
}

async function networkFirst(request, cacheName, { key = request, max, timeoutMs } = {}) {
  const cache = await caches.open(cacheName)
  const network = fetch(request).then(async (response) => {
    if (response.ok) await store(cacheName, key, response.clone(), max)
    return response
  })
  network.catch(() => {})
  const cachedFallback = () => cache.match(key)

  if (!timeoutMs) {
    return network.catch(async (error) => (await cachedFallback()) ?? Promise.reject(error))
  }

  const timeout = new Promise((resolve) => setTimeout(resolve, timeoutMs, null))
  try {
    const winner = await Promise.race([network, timeout])
    if (winner) return winner
    const cached = await cachedFallback()
    return cached ?? network
  } catch (error) {
    const cached = await cachedFallback()
    if (cached) return cached
    throw error
  }
}
