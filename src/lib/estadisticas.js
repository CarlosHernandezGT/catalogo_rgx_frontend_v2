import { API_URL } from '../config.js'

// Estadísticas anónimas: qué productos se abren y cuántas veces tocan "Pedir".
// No se guarda nada de la persona (ni IP ni identificador), solo contadores por día.
// Los eventos se juntan y se envían cada pocos segundos o al salir de la página.
let cola = []
let temporizador = null

function enviar() {
  clearTimeout(temporizador)
  temporizador = null
  if (!cola.length) return
  const datos = JSON.stringify(cola.splice(0, 30))
  try {
    // text/plain evita la consulta previa de CORS y funciona aunque la página se cierre
    const ok = navigator.sendBeacon?.(`${API_URL}/api/eventos`, new Blob([datos], { type: 'text/plain' }))
    if (!ok) fetch(`${API_URL}/api/eventos`, { method: 'POST', body: datos, keepalive: true }).catch(() => {})
  } catch {
    /* las estadísticas nunca deben romper la página */
  }
}

// El mismo evento repetido en menos de 1.5 s se cuenta una sola vez (doble toque, recargas internas)
const recientes = new Map()

export function registrar(tipo, productoId = 0, detalle = '') {
  if (import.meta.env.DEV && !import.meta.env.VITE_ESTADISTICAS_EN_DEV) return // no contar tus pruebas locales
  const clave = `${tipo}|${productoId}|${detalle}`
  const ahora = Date.now()
  if (ahora - (recientes.get(clave) ?? 0) < 1500) return
  recientes.set(clave, ahora)
  cola.push({ tipo, producto_id: productoId, detalle })
  if (cola.length >= 20) enviar()
  else if (!temporizador) temporizador = setTimeout(enviar, 4000)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', enviar)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar())
}

// ---------- De dónde llegan ----------
// 1) Si el enlace trae ?ref=algo (ej. ?ref=bio-instagram o ?ref=qr-bazar), se usa eso.
// 2) Si no, se mira la página anterior (Instagram, Facebook, Google…).
// 3) Sin página anterior: "directo" (enlace guardado, escrito a mano o abierto desde WhatsApp).
const REDES = [
  [/instagram\./, 'Instagram'],
  [/(facebook|fb)\./, 'Facebook'],
  [/(whatsapp|wa\.me)/, 'WhatsApp'],
  [/tiktok\./, 'TikTok'],
  [/google\./, 'Google'],
  [/bing\./, 'Bing'],
  [/(t\.co|twitter\.|x\.com)/, 'X / Twitter'],
  [/youtube\./, 'YouTube'],
]

function calcularOrigen() {
  try {
    const p = new URLSearchParams(window.location.search)
    const ref = p.get('ref') || p.get('utm_source')
    if (ref) return ref.slice(0, 40)
    if (!document.referrer) return 'directo'
    const host = new URL(document.referrer).hostname.replace(/^www\./, '')
    if (host === window.location.hostname) return ''
    return REDES.find(([re]) => re.test(host))?.[1] ?? host
  } catch {
    return 'directo'
  }
}

// Se calcula una sola vez al cargar la página, antes de que los filtros cambien la URL
const ORIGEN = typeof window !== 'undefined' ? calcularOrigen() : ''
let visitaContada = false
export function registrarVisita() {
  if (visitaContada) return
  visitaContada = true
  registrar('visita', 0, ORIGEN)
}
export const detectarOrigen = () => ORIGEN

// ---------- Desde qué botón abren el formulario de pedido ----------
let origenPedido = ''
let ultimaApertura = 0
export const marcarOrigenPedido = (donde) => {
  origenPedido = donde
}
// Devuelve null si el formulario ya se contó hace un instante (el mismo abrir)
export function tomarOrigenPedido() {
  if (Date.now() - ultimaApertura < 1500) return null
  ultimaApertura = Date.now()
  const o = origenPedido || 'enlace directo'
  origenPedido = ''
  return o
}
