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

// Quita tildes y pasa a minúsculas para comparar búsquedas
export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const enlaceProducto = (p) => `${window.location.origin}${window.location.pathname}#/producto/${p.id}`

export function mensajeProducto(p, cantidad = 1) {
  return [
    'Hola, me interesa este producto:',
    '',
    `Producto: *${p.nombre}*`,
    cantidad > 1 ? `Cantidad: ${cantidad}` : null,
    `Precio: ${quetzales(precioUnitario(p, cantidad))}${cantidad > 1 ? ` c/u (total ${quetzales(precioUnitario(p, cantidad) * cantidad)})` : ''}`,
    `Ver: ${enlaceProducto(p)}`,
  ]
    .filter((l) => l !== null)
    .join('\n')
}

export function mensajeCotizacion(items) {
  const lineas = items.map(
    ({ producto: p, cantidad }) =>
      `• ${cantidad} x *${p.nombre}* (${quetzales(precioUnitario(p, cantidad))} c/u) = ${quetzales(precioUnitario(p, cantidad) * cantidad)}`
  )
  const total = items.reduce((s, { producto, cantidad }) => s + precioUnitario(producto, cantidad) * cantidad, 0)
  return ['Hola, quiero cotizar estos productos:', '', ...lineas, '', `Total aproximado: *${quetzales(total)}*`].join('\n')
}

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
