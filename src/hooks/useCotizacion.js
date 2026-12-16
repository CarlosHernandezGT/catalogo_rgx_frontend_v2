import { useCallback, useEffect, useState } from 'react'

// Lista de cotización guardada en el navegador.
// Cada renglón es un producto con su color y texto: la misma esfera con dos nombres distintos
// son dos renglones. [{ clave, id, cantidad, color, texto }]
const CLAVE = 'rgx_cotizacion_v2'
const CLAVE_VIEJA = 'rgx_cotizacion_v1'

const claveDe = (id, color = '', texto = '') => `${id}|${color}|${texto}`

function leer() {
  try {
    let v = JSON.parse(localStorage.getItem(CLAVE))
    if (!Array.isArray(v)) v = JSON.parse(localStorage.getItem(CLAVE_VIEJA)) // listas guardadas con la versión anterior
    if (!Array.isArray(v)) return []
    return v
      .filter((x) => Number.isInteger(x?.id) && x.cantidad > 0)
      .map((x) => ({ ...x, color: x.color ?? '', texto: x.texto ?? '', clave: claveDe(x.id, x.color, x.texto) }))
  } catch {
    return []
  }
}

export function useCotizacion() {
  const [items, setItems] = useState(leer)

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items))
    } catch {
      /* almacenamiento bloqueado: la lista dura mientras la página esté abierta */
    }
  }, [items])

  const agregar = useCallback((id, cantidad = 1, { color = '', texto = '' } = {}) => {
    const clave = claveDe(id, color, texto)
    setItems((prev) => {
      const ya = prev.find((x) => x.clave === clave)
      if (ya) return prev.map((x) => (x.clave === clave ? { ...x, cantidad: Math.min(99, x.cantidad + cantidad) } : x))
      return [...prev, { clave, id, cantidad: Math.min(99, cantidad), color, texto }]
    })
  }, [])

  const cambiar = useCallback((clave, cantidad) => {
    setItems((prev) =>
      cantidad <= 0
        ? prev.filter((x) => x.clave !== clave)
        : prev.map((x) => (x.clave === clave ? { ...x, cantidad: Math.min(99, cantidad) } : x))
    )
  }, [])

  const quitar = useCallback((clave) => setItems((prev) => prev.filter((x) => x.clave !== clave)), [])
  const vaciar = useCallback(() => setItems([]), [])

  return { items, agregar, cambiar, quitar, vaciar }
}
