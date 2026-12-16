// Busca el código de color para pintar las muestras.
// Primero en los colores del material del producto; si no está, en cualquier material
// o en la paleta anterior; si no aparece, gris.
export function crearPaleta(config) {
  const porMaterial = new Map()
  const general = new Map()
  for (const m of config?.materiales ?? []) {
    const mapa = new Map((m.colores ?? []).map((c) => [c.nombre, c.hex]))
    porMaterial.set(m.nombre.toLowerCase(), mapa)
    mapa.forEach((hex, nombre) => !general.has(nombre) && general.set(nombre, hex))
  }
  for (const c of config?.colores ?? []) if (!general.has(c.nombre)) general.set(c.nombre, c.hex)

  return {
    hex: (material, color) =>
      porMaterial.get(String(material ?? '').trim().toLowerCase())?.get(color) ?? general.get(color) ?? '#777777',
  }
}
