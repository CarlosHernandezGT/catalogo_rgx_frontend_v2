// Service worker del catálogo: permite instalarlo como app y que abra rápido.
// - Páginas: primero la red; sin conexión, la última versión guardada.
// - Archivos de /assets (tienen nombre único por versión): se guardan para siempre.
// - Fotos, fondos e íconos propios: se muestran desde el caché y se actualizan en segundo plano.
// - La API, Supabase y las fuentes NO pasan por aquí (siempre van directo a la red).
// Si cambias este archivo, sube VERSION para que los navegadores borren el caché viejo.
const VERSION = 'rgx-v2'
const INICIALES = ['/', '/logo.webp', '/fondos/1.webp', '/manifest.webmanifest', '/iconos/icono-192.png']
// Página guardada para cada dirección (el catálogo y el panel no se mezclan)
const paginaDe = (url) => (/^\/admin(\.html)?$/.test(url.pathname) ? '/admin.html' : '/')

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(INICIALES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone()
          if (r.ok) caches.open(VERSION).then((c) => c.put(paginaDe(url), copia))
          return r
        })
        .catch(() => caches.match(paginaDe(url)))
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((r) => {
            if (r.ok) {
              const copia = r.clone()
              caches.open(VERSION).then((c) => c.put(req, copia))
            }
            return r
          })
      )
    )
    return
  }

  if (/^\/(fotos|fondos|iconos)\/|^\/logo\.webp$/.test(url.pathname)) {
    e.respondWith(
      caches.open(VERSION).then((c) =>
        c.match(req).then((hit) => {
          const red = fetch(req)
            .then((r) => {
              if (r.ok) c.put(req, r.clone())
              return r
            })
            .catch(() => hit)
          return hit || red
        })
      )
    )
  }
})
