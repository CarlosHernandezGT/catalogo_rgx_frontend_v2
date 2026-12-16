import { useEffect, useState } from 'react'

// Rutas con hash para que funcione en un Static Site sin configuración extra:
//   #/            catálogo
//   #/producto/12 detalle del producto 12
//   #/admin       panel de administración
export function useRuta() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const cambiar = () => setHash(window.location.hash)
    window.addEventListener('hashchange', cambiar)
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])

  return hash
}

export function productoDeRuta(hash) {
  const m = /^#\/producto\/(\d+)/.exec(hash)
  return m ? Number(m[1]) : null
}

export function irA(hash) {
  window.location.hash = hash
}
