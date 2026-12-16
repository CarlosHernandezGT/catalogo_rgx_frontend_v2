// Colores por partes: un producto puede tener varias partes con su propio color
// (ej. "Esfera" y "Letras"). Los productos de la versión anterior, con una lista
// simple de colores, se tratan como una sola parte llamada "Color".
export function partesDe(p) {
  if (Array.isArray(p?.colores_partes) && p.colores_partes.length) return p.colores_partes
  if (p?.colores?.length) return [{ parte: 'Color', colores: p.colores }]
  return []
}

// Texto para el mensaje y la cotización.
// Una parte: "Rojo". Varias: "Esfera: Rojo · Letras: Blanco"
export function textoColores(partes, eleccion) {
  if (partes.length === 1) return eleccion[partes[0].parte] ?? ''
  return partes
    .filter((pt) => eleccion[pt.parte])
    .map((pt) => `${pt.parte}: ${eleccion[pt.parte]}`)
    .join(' · ')
}

export const etiquetaColores = (texto) => (texto.includes(' · ') || texto.includes(': ') ? 'Colores' : 'Color')
