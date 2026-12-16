import { useCallback, useEffect, useState } from 'react'

// Lista de cotización guardada en el navegador: [{ id, cantidad }]
const CLAVE = 'rgx_cotizacion_v1'

function leer() {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE))
    return Array.isArray(v) ? v.filter((x) => Number.isInteger(x?.id) && x.cantidad > 0) : []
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

  const agregar = useCallback((id, cantidad = 1) => {
    setItems((prev) => {
      const ya = prev.find((x) => x.id === id)
      if (ya) return prev.map((x) => (x.id === id ? { ...x, cantidad: Math.min(99, x.cantidad + cantidad) } : x))
      return [...prev, { id, cantidad: Math.min(99, cantidad) }]
    })
  }, [])

  const cambiar = useCallback((id, cantidad) => {
    setItems((prev) =>
      cantidad <= 0 ? prev.filter((x) => x.id !== id) : prev.map((x) => (x.id === id ? { ...x, cantidad: Math.min(99, cantidad) } : x))
    )
  }, [])

  const quitar = useCallback((id) => setItems((prev) => prev.filter((x) => x.id !== id)), [])
  const vaciar = useCallback(() => setItems([]), [])

  return { items, agregar, cambiar, quitar, vaciar }
}
