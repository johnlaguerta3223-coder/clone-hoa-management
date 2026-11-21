/*
 * UHVHAI HOA Management System - PWA Service Worker
 * Enables installability on mobile (Android/iOS) and desktop (Chrome/Edge)
 * using a safe network-first strategy that never breaks dynamic routes or APIs.
 */
const CACHE_NAME = "uhvhai-pwa-v1"
const STATIC_ASSETS = [
  "/logo.svg",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
  )
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET") return

  const url = new URL(req.url)
  // Never intercept cross-origin requests or API routes
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith("/api/")) return

  // Network-first with cache fallback for static assets
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (
          res &&
          res.status === 200 &&
          (url.pathname.startsWith("/icons/") ||
            url.pathname === "/logo.svg" ||
            url.pathname.startsWith("/_next/static/"))
        ) {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {})
        }
        return res
      })
      .catch(async () => {
        const cached = await caches.match(req)
        if (cached) return cached
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
        })
      })
  )
})
