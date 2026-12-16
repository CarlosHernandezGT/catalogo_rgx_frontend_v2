// Medidas por casillas: escribes 10 en "Ancho" y se guarda "10 cm ancho".
// El texto final queda así: "10 cm ancho × 15 cm alto × 2 cm grueso" (omite las vacías).

export const CAMPOS_MEDIDA = [
  { clave: 'ancho', etiqueta: 'Ancho' },
  { clave: 'alto', etiqueta: 'Alto' },
  { clave: 'grueso', etiqueta: 'Grueso' },
]

export const MEDIDAS_VACIAS = { ancho: '', alto: '', grueso: '' }

// Acepta "10", "10,5", "10.5 cm"; devuelve "10.5" o '' si no es un número válido
export function limpiarNumero(v) {
  const m = String(v ?? '').replace(',', '.').match(/\d+(\.\d+)?/)
  if (!m) return ''
  return String(Number(m[0]))
}

export function componerMedidas(m) {
  return CAMPOS_MEDIDA.map(({ clave }) => {
    const n = limpiarNumero(m?.[clave])
    return n ? `${n} cm ${clave}` : null
  })
    .filter(Boolean)
    .join(' × ')
}

// Lee un texto guardado y lo separa en casillas. Si el texto es de antes y no tiene
// el formato, devuelve las casillas vacías y "anterior" con el texto original.
export function parsearMedidas(texto) {
  const t = String(texto ?? '').trim()
  if (!t) return { ...MEDIDAS_VACIAS, anterior: '' }
  const resultado = { ...MEDIDAS_VACIAS }
  let encontradas = 0
  for (const { clave } of CAMPOS_MEDIDA) {
    const m = t.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*cm\\s*${clave}`, 'i'))
    if (m) {
      resultado[clave] = limpiarNumero(m[1])
      encontradas++
    }
  }
  return encontradas ? { ...resultado, anterior: '' } : { ...resultado, anterior: t }
}
