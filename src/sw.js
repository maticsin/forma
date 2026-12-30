/* Delovanje brez interneta. Vrednosti v __…__ vpiše vite.config.ts. */
const CORE = 'forma-__VERSION__'
const core = '__CORE__'
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(core.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('forma-') && k !== CORE) await caches.delete(k)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET') return
  if (u.origin === location.origin) {
    if (e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname)) { e.respondWith(caches.open(CORE).then(c => c.match('./', { ignoreVary: true })).then(r => r ?? fetch(e.request))); return }
    e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then(r => r ?? fetch(e.request)))
  }
})
