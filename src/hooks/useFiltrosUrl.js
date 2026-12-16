import { useCallback, useEffect, useState } from 'react'

// Búsqueda, categoría, orden y "solo ofertas" viven en la URL (?q=&cat=&orden=&ofertas=1)
// para poder compartir un enlace con los filtros puestos.
const DEFAULT = { q: '', cat: 'TODOS', orden: 'destacados', ofertas: false }

function leer() {
  const s = new URLSearchParams(window.location.search)
  return {
    q: s.get('q') ?? DEFAULT.q,
    cat: s.get('cat') ?? DEFAULT.cat,
    orden: s.get('orden') ?? DEFAULT.orden,
    ofertas: s.get('ofertas') === '1',
  }
}

function escribir(f) {
  // Se conservan los parámetros que no son de filtros (ej. ?ref=qr-bazar)
  const s = new URLSearchParams(window.location.search)
  ;['q', 'cat', 'orden', 'ofertas'].forEach((k) => s.delete(k))
  if (f.q) s.set('q', f.q)
  if (f.cat !== DEFAULT.cat) s.set('cat', f.cat)
  if (f.orden !== DEFAULT.orden) s.set('orden', f.orden)
  if (f.ofertas) s.set('ofertas', '1')
  const qs = s.toString()
  const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
  window.history.replaceState(null, '', url)
}

export function useFiltrosUrl() {
  const [filtros, setFiltros] = useState(leer)

  useEffect(() => {
    escribir(filtros)
  }, [filtros])

  useEffect(() => {
    const alVolver = () => setFiltros(leer())
    window.addEventListener('popstate', alVolver)
    return () => window.removeEventListener('popstate', alVolver)
  }, [])

  const poner = useCallback((cambios) => setFiltros((f) => ({ ...f, ...cambios })), [])
  const limpiar = useCallback(() => setFiltros(DEFAULT), [])

  const activos = filtros.q !== '' || filtros.cat !== 'TODOS' || filtros.ofertas

  return { filtros, poner, limpiar, activos }
}
