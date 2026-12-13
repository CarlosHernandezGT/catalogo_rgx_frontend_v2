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
