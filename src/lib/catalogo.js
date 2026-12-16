import { API_URL } from '../config.js'

// Guarda la última respuesta en el navegador para mostrar el catálogo al instante
// (sobre todo cuando el servidor de Render está "despertando") y luego refrescarlo.
const CLAVE = 'rgx_catalogo_v1'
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

function guardarCache(productos, categorias) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), productos, categorias }))
  } catch {
    /* almacenamiento lleno o bloqueado */
  }
}

export async function cargarCatalogo(signal) {
  const [rp, rc] = await Promise.all([
    fetch(`${API_URL}/api/productos`, { signal }),
    fetch(`${API_URL}/api/categorias`, { signal }),
  ])
  if (!rp.ok || !rc.ok) throw new Error('Respuesta no válida')
  const productos = await rp.json()
  const categorias = (await rc.json()).map((c) => c.nombre)
  guardarCache(productos, categorias)
  return { productos, categorias }
}
