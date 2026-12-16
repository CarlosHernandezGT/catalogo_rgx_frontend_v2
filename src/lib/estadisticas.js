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

export function registrar(tipo, productoId = 0) {
  if (import.meta.env.DEV && !import.meta.env.VITE_ESTADISTICAS_EN_DEV) return // no contar tus pruebas locales
  cola.push({ tipo, producto_id: productoId })
  if (cola.length >= 20) enviar()
  else if (!temporizador) temporizador = setTimeout(enviar, 4000)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', enviar)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar())
}
