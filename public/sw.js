/*
 * Cleanup worker for stale localhost service-worker registrations.
 * This project does not use offline caching, so remove old caches and then
 * unregister this worker after it replaces any previously installed worker.
 */
self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()

      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map((name) => caches.delete(name)))
      await self.registration.unregister()

      const clients = await self.clients.matchAll({ type: "window" })
      await Promise.all(clients.map((client) => client.navigate(client.url)))
    })()
  )
})
