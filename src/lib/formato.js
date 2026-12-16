import { WHATSAPP, INSTAGRAM } from '../config.js'

export const quetzales = (n) => `Q${Number(n || 0).toFixed(2)}`

// ---------- Precios ----------
export const tieneDescuento = (p) => p.precio_final < p.precio

// Texto de la etiqueta: "-20%" o "-Q15"
export const etiquetaDescuento = (p) =>
  p.descuento > 0 && !(p.descuento_monto > 0) ? `-${p.descuento}%` : `-Q${+(p.precio - p.precio_final).toFixed(2)}`

export const tieneMayoreo = (p) => p.precio_mayoreo != null && p.precio_mayoreo < p.precio_final

// Precio por unidad según la cantidad (aplica el precio por cantidad si conviene más)
export function precioUnitario(p, cantidad = 1) {
  if (tieneMayoreo(p) && cantidad >= (p.cantidad_mayoreo ?? 2)) return p.precio_mayoreo
  return p.precio_final
}

// En la cotización, el precio por cantidad cuenta todas las piezas del mismo producto,
// aunque tengan color o texto distinto (2 esferas con nombres distintos = 2 esferas)
export function piezasPorProducto(items) {
  const m = new Map()
  items.forEach(({ producto, cantidad }) => m.set(producto.id, (m.get(producto.id) ?? 0) + cantidad))
  return m
}

export const precioEnCotizacion = (p, piezas) => precioUnitario(p, piezas.get(p.id) ?? 1)

export const totalCotizacion = (items) => {
  const piezas = piezasPorProducto(items)
  return items.reduce((s, { producto, cantidad }) => s + precioEnCotizacion(producto, piezas) * cantidad, 0)
}

// Quita tildes y pasa a minúsculas para comparar búsquedas
export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const enlaceProducto = (p) => `${window.location.origin}${window.location.pathname}#/producto/${p.id}`

// Líneas de color y texto personalizado (solo si se eligieron)
function lineasOpciones(p, { color, texto } = {}) {
  return [
    color ? `${color.includes(': ') ? 'Colores' : 'Color'}: ${color}` : null,
    texto ? `${p.texto_etiqueta || 'Texto personalizado'}: "${texto}"` : null,
  ]
}

export function mensajeProducto(p, cantidad = 1, opciones = {}) {
  const unit = precioUnitario(p, cantidad)
  return [
    'Hola, me interesa este producto:',
    '',
    `Producto: *${p.nombre}*`,
    ...lineasOpciones(p, opciones),
    cantidad > 1 ? `Cantidad: ${cantidad}` : null,
    `Precio: ${quetzales(unit)}${cantidad > 1 ? ` c/u (total ${quetzales(unit * cantidad)})` : ''}`,
    `Ver: ${enlaceProducto(p)}`,
  ]
    .filter((l) => l !== null)
    .join('\n')
}

export function mensajeCotizacion(items) {
  const piezas = piezasPorProducto(items)
  const lineas = items.flatMap(({ producto: p, cantidad, color, texto }) => {
    const unit = precioEnCotizacion(p, piezas)
    const extras = [color && (color.includes(': ') ? color : `color ${color}`), texto && `"${texto}"`].filter(Boolean).join(', ')
    return [`• ${cantidad} x *${p.nombre}*${extras ? ` (${extras})` : ''}: ${quetzales(unit)} c/u = ${quetzales(unit * cantidad)}`]
  })
  const total = totalCotizacion(items)
  return ['Hola, quiero cotizar estos productos:', '', ...lineas, '', `Total aproximado: *${quetzales(total)}*`].join('\n')
}

// ---------- Promociones con fecha de fin ----------
export function promoHasta(p) {
  if (!tieneDescuento(p) || !p.descuento_hasta) return null
  const fecha = new Date(p.descuento_hasta)
  return Number.isNaN(fecha.getTime()) || fecha < new Date() ? null : fecha
}

export const fechaCorta = (fecha) =>
  fecha.toLocaleDateString('es-GT', { day: 'numeric', month: 'short', timeZone: 'America/Guatemala' }).replace('.', '')

export const MENSAJE_PERSONALIZADO =
  'Hola, quiero cotizar una pieza personalizada en 3D. Te cuento mi idea:'

export const linkWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
export const linkInstagram = () => `https://ig.me/m/${INSTAGRAM}`
export const perfilInstagram = () => `https://instagram.com/${INSTAGRAM}`

// Instagram no acepta texto en el enlace: se copia el mensaje para pegarlo en el chat
export async function abrirInstagramConMensaje(texto) {
  let copiado = false
  try {
    await navigator.clipboard.writeText(texto)
    copiado = true
  } catch {
    /* sin permiso de portapapeles */
  }
  window.open(linkInstagram(), '_blank', 'noopener')
  return copiado
}
