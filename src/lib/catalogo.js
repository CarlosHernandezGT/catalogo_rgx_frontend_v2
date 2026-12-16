import { API_URL } from '../config.js'

// Guarda la última respuesta en el navegador para mostrar el catálogo al instante
// (sobre todo cuando el servidor de Render está "despertando") y luego refrescarlo.
const CLAVE = 'rgx_catalogo_v2'
const MAX_EDAD = 24 * 60 * 60 * 1000

export function leerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE))
    if (c && Date.now() - c.t < MAX_EDAD && Array.isArray(c.productos)) return c
  } catch {
    /* almacenamiento no disponible */
  }
  return null
}

function guardarCache(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), ...datos }))
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
}

// Aviso, colores y trabajos son opcionales: si fallan, el catálogo se muestra igual
const opcional = (ruta, signal, vacio) =>
  fetch(`${API_URL}${ruta}`, { signal })
    .then((r) => (r.ok ? r.json() : vacio))
    .catch((err) => {
      if (err.name === 'AbortError') throw err
      return vacio
    })

export async function cargarCatalogo(signal) {
  const [rp, rc, config, trabajos] = await Promise.all([
    fetch(`${API_URL}/api/productos`, { signal }),
    fetch(`${API_URL}/api/categorias`, { signal }),
    opcional('/api/config', signal, { aviso: null, colores: [] }),
    opcional('/api/trabajos', signal, []),
  ])
  if (!rp.ok || !rc.ok) throw new Error('Respuesta no válida')
  const datos = {
    productos: await rp.json(),
    categorias: (await rc.json()).map((c) => c.nombre),
    config,
    trabajos: Array.isArray(trabajos) ? trabajos : [],
  }
  guardarCache(datos)
  return datos
}
