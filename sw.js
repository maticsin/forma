/* Delovanje brez interneta. Vrednosti v __…__ vpiše vite.config.ts. */
const CORE = 'forma-da61c68ad78a'
const core = ["./","assets/archivo-latin-ext-wdth-normal-DoIm6L5f.woff2","assets/archivo-latin-wdth-normal-BiZWqQLQ.woff2","assets/index-DAMWobpV.css","assets/index-eHoal0M7.js","assets/zxing_reader-xXr49bmf.wasm","data/exercises.json","data/foods.json","data/products.json","icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest"]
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
