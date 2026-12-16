// Datos para abrir el formulario "Pedido personalizado" ya llenado
// (por ejemplo, desde un modelo destacado de MakerWorld).
let prellenado = null

export function prepararPedido(datos) {
  prellenado = datos
}

// Se lee al abrir el formulario y se borra después de mostrarlo (ver FormPedido)
export const verPrellenado = () => prellenado
export function limpiarPrellenado() {
  prellenado = null
}

// Búsqueda en MakerWorld (el sitio de modelos de Bambu Lab), en español
export const buscarEnMakerWorld = (termino) =>
  `https://makerworld.com/es/search/models?keyword=${encodeURIComponent(String(termino ?? '').trim())}`
