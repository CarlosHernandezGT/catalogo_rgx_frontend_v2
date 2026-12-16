import { API_URL } from '../config.js'

const CLAVE = 'rgx_admin_token'

export const guardarToken = (t) => localStorage.setItem(CLAVE, t)
export const leerToken = () => localStorage.getItem(CLAVE)
export const borrarToken = () => localStorage.removeItem(CLAVE)

export class ErrorApi extends Error {
  constructor(mensaje, estado) {
    super(mensaje)
    this.estado = estado
  }
}

export async function api(ruta, { metodo = 'GET', cuerpo, auth = true } = {}) {
  const headers = {}
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) headers.Authorization = `Bearer ${leerToken()}`

  let res
  try {
    res = await fetch(`${API_URL}/api/admin${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Si estaba dormido, espera unos segundos e intenta de nuevo.', 0)
  }

  if (res.status === 204) return null
  const datos = await res.json().catch(() => ({}))
  if (!res.ok) throw new ErrorApi(datos.error || 'Error inesperado', res.status)
  return datos
}

// Sube imágenes (File[]) al backend, que las optimiza y guarda en Supabase.
// Devuelve las URLs públicas en el mismo orden.
export async function subirFotos(archivos) {
  const datos = new FormData()
  for (const a of archivos) datos.append('fotos', a)

  let res
  try {
    res = await fetch(`${API_URL}/api/admin/fotos`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${leerToken()}` },
      body: datos,
    })
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor para subir las fotos.', 0)
  }
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new ErrorApi(json.error || 'No se pudieron subir las fotos', res.status)
  return json.fotos
}
