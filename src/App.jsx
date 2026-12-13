import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import Galeria from './Galeria.jsx'
import { API_URL, WHATSAPP, INSTAGRAM, NEGOCIO } from './config.js'

function linkWhatsApp(p) {
  const mensaje = [
    'Hola, me interesa este producto:',
    '', // Línea en blanco
    `Producto: *${p.nombre}*`,
    `Precio: Q${p.precio_final}`,
    '',
  ].join('\n')

  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`
}

function pedirPorInstagram(p) {
  const mensaje = [
    'Hola, me interesa este producto:',
    '',
    `Producto: ${p.nombre}`,
    `Precio: Q${p.precio_final}`,
    '',
  ].join('\n')

  navigator.clipboard.writeText(mensaje).catch(() => {})
  window.open(`https://ig.me/m/${INSTAGRAM}`, '_blank')
}

export default function App() {
  const contenedor = useRef(null)
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [filtroActivo, setFiltroActivo] = useState('TODOS')
  const [estado, setEstado] = useState('cargando') // cargando | listo | error

  useEffect(() => {
    const ctrl = new AbortController()
    async function cargar() {
      try {
        const [rp, rc] = await Promise.all([
          fetch(`${API_URL}/api/productos`, { signal: ctrl.signal }),
          fetch(`${API_URL}/api/categorias`, { signal: ctrl.signal }),
        ])
        if (!rp.ok || !rc.ok) throw new Error('Respuesta no válida')
        setProductos(await rp.json())
        setCategorias((await rc.json()).map((c) => c.nombre))
        setEstado('listo')
      } catch (err) {
        if (err.name !== 'AbortError') setEstado('error')
      }
    }
    cargar()
    return () => ctrl.abort()
  }, [])

  const visibles =
    filtroActivo === 'TODOS'
      ? productos
      : productos.filter((p) => p.categorias?.includes(filtroActivo))

  // Animación del encabezado: solo una vez
  useGSAP(() => {
    gsap.from('.encabezado', { y: -30, autoAlpha: 0, duration: 0.8, ease: 'power3.out' })
  }, { scope: contenedor })

  // Animación de tarjetas: al cargar y cada vez que cambia el filtro
  useGSAP(() => {
    if (estado !== 'listo') return
    gsap.from('.tarjeta', {
      y: 40,
      autoAlpha: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out',
    })
  }, { scope: contenedor, dependencies: [estado, filtroActivo], revertOnUpdate: true })

  return (
    <div ref={contenedor}>
      <header className="encabezado">
        <h1>
          <img src="/logo.webp" alt={NEGOCIO} className="logo" />
        </h1>
        <p>Catálogo de productos</p>
      </header>

      {estado === 'listo' && (
        <nav className="filtros">
          {['TODOS', ...categorias].map((c) => (
            <button
              key={c}
              className={c === filtroActivo ? 'filtro activo' : 'filtro'}
              onClick={() => setFiltroActivo(c)}
            >
              {c}
            </button>
          ))}
        </nav>
      )}

      {estado === 'cargando' && (
        <p className="mensaje">Cargando productos… la primera visita puede tardar unos segundos.</p>
      )}
      {estado === 'error' && (
        <p className="mensaje">No pudimos cargar el catálogo. Intenta de nuevo en unos minutos.</p>
      )}
      {estado === 'listo' && visibles.length === 0 && (
        <p className="mensaje">No hay productos en esta categoría todavía.</p>
      )}

      <main className="grid">
        {visibles.map((p) => (
          <article className="tarjeta" key={p.id}>
            <div className="foto-wrap">
              <Galeria fotos={p.fotos} nombre={p.nombre} />
              {p.descuento > 0 && p.disponible && <span className="oferta">-{p.descuento}%</span>}
            </div>
            <div className="info">
              <h2>{p.nombre}</h2>
              {p.material && <p>Material: {p.material}</p>}
              {p.dimensiones && <p>Medidas: {p.dimensiones}</p>}
              {p.categorias?.length > 0 && <p>Categoría: {p.categorias.join(', ')}</p>}
              <p className="descripcion">{p.descripcion}</p>
              {p.descuento > 0 ? (
                <p className="precio">
                  <span className="precio-viejo">Q{Number(p.precio).toFixed(2)}</span>{' '}
                  Q{Number(p.precio_final).toFixed(2)}
                </p>
              ) : (
                <p className="precio">Q{Number(p.precio).toFixed(2)}</p>
              )}

              {p.disponible ? (
                <div className="botones">
                  <a className="btn wa" href={linkWhatsApp(p)} target="_blank" rel="noreferrer">
                    Pedir por WhatsApp
                  </a>
                  <button className="btn ig" onClick={() => pedirPorInstagram(p)}>
                    Pedir por Instagram
                  </button>
                  <p className="nota">Se copia el mensaje, pégalo en el chat.</p>
                </div>
              ) : (
                <p className="agotado">Agotado</p>
              )}
            </div>
          </article>
        ))}
      </main>

      <footer className="pie">© {new Date().getFullYear()} {NEGOCIO}</footer>
    </div>
  )
}
