import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { NEGOCIO, INSTAGRAM } from './config.js'
import { HERO, PASOS, PREGUNTAS } from './contenido.js'
import { cargarCatalogo, leerCache } from './lib/catalogo.js'
import { normalizar, linkWhatsApp, perfilInstagram, MENSAJE_PERSONALIZADO } from './lib/formato.js'
import { useCotizacion } from './hooks/useCotizacion.js'
import { useFiltrosUrl } from './hooks/useFiltrosUrl.js'
import { productoDeRuta, irA } from './hooks/useRuta.js'
import Tarjeta, { TarjetaEsqueleto } from './components/Tarjeta.jsx'
import Detalle from './components/Detalle.jsx'
import Cotizacion from './components/Cotizacion.jsx'
import FormPedido from './components/FormPedido.jsx'
import Trabajos from './components/Trabajos.jsx'
import PantallaImprimiendo from './components/PantallaImprimiendo.jsx'
import Vitrina from './components/Vitrina.jsx'
import { buscarEnMakerWorld } from './lib/pedido.js'
import { registrar, registrarVisita, marcarOrigenPedido } from './lib/estadisticas.js'
import { crearPaleta } from './lib/paleta.js'
import { IcoBuscar, IcoLista, IcoCerrar, IcoWhatsApp, IcoInstagram } from './components/Iconos.jsx'

gsap.registerPlugin(useGSAP)

const ORDENES = {
  destacados: { nombre: 'Destacados', fn: () => 0 },
  'precio-asc': { nombre: 'Precio: menor a mayor', fn: (a, b) => a.precio_final - b.precio_final },
  'precio-desc': { nombre: 'Precio: mayor a menor', fn: (a, b) => b.precio_final - a.precio_final },
  ofertas: { nombre: 'Mayor descuento', fn: (a, b) => (b.precio - b.precio_final) / b.precio - (a.precio - a.precio_final) / a.precio || 0 },
  nombre: { nombre: 'Nombre (A-Z)', fn: (a, b) => a.nombre.localeCompare(b.nombre, 'es') },
}

export default function App({ hash }) {
  const contenedor = useRef(null)
  const cache = useRef(leerCache())
  const [productos, setProductos] = useState(cache.current?.productos ?? [])
  const [categorias, setCategorias] = useState(cache.current?.categorias ?? [])
  const [config, setConfig] = useState(cache.current?.config ?? { aviso: null, colores: [] })
  const [trabajos, setTrabajos] = useState(cache.current?.trabajos ?? [])
  const [estado, setEstado] = useState(cache.current ? 'listo' : 'cargando') // cargando | listo | error
  const [lento, setLento] = useState(false)
  const [intento, setIntento] = useState(0)
  const [intentoAuto, setIntentoAuto] = useState(0) // reintentos automáticos mientras el servidor despierta
  const [cajonAbierto, setCajonAbierto] = useState(false)
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)

  const { filtros, poner, limpiar, activos } = useFiltrosUrl()
  const cot = useCotizacion()

  // ---------- Datos ----------
  useEffect(() => {
    const ctrl = new AbortController()
    // Si en 1.2 s no hay respuesta, el servidor probablemente está dormido: se muestra la pantalla grande
    const t = setTimeout(() => setLento(true), 1200)
    let reintento
    cargarCatalogo(ctrl.signal)
      .then(({ productos, categorias, config, trabajos }) => {
        setProductos(productos)
        setCategorias(categorias)
        setConfig(config)
        setTrabajos(trabajos)
        setEstado('listo')
        setIntentoAuto(0)
        setLento(false)
        clearTimeout(t)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        // Mientras despierta, Render a veces responde con error: se reintenta solo hasta 3 veces
        if (intentoAuto < 3) {
          reintento = setTimeout(() => {
            setIntentoAuto((n) => n + 1)
            setIntento((n) => n + 1)
          }, 3000)
          return
        }
        clearTimeout(t)
        setLento(false)
        // Si ya mostramos datos guardados, no se reemplazan por un error
        setEstado((e) => (e === 'listo' ? 'listo' : 'error'))
      })
    return () => {
      clearTimeout(t)
      clearTimeout(reintento)
      ctrl.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento])

  useEffect(() => registrarVisita(), [])

  // Material + nombre del color -> código para pintar las muestras
  const paleta = useMemo(() => crearPaleta(config), [config])

  const avisar = useCallback((texto) => {
    setAviso({ texto, id: Date.now() })
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setAviso(null), 3000)
  }, [])

  // ---------- Filtros ----------
  const visibles = useMemo(() => {
    const q = normalizar(filtros.q.trim())
    const orden = ORDENES[filtros.orden] ?? ORDENES.destacados
    return productos
      .filter((p) => filtros.cat === 'TODOS' || p.categorias?.includes(filtros.cat))
      .filter((p) => !filtros.ofertas || (p.precio_final < p.precio && p.disponible))
      .filter(
        (p) =>
          !q ||
          normalizar([p.nombre, p.descripcion, p.material, ...(p.categorias ?? [])].join(' ')).includes(q)
      )
      .map((p, i) => ({ p, i }))
      .sort((a, b) => Number(b.p.disponible) - Number(a.p.disponible) || orden.fn(a.p, b.p) || a.i - b.i)
      .map(({ p }) => p)
  }, [productos, filtros])

  const buscados = useRef(new Set())
  useEffect(() => {
    const termino = normalizar(filtros.q.trim())
    if (termino.length < 3 || estado !== 'listo') return
    const t = setTimeout(() => {
      const clave = `${termino}|${visibles.length === 0}`
      if (buscados.current.has(clave)) return
      buscados.current.add(clave)
      registrar(visibles.length ? 'busqueda' : 'busqueda_vacia', 0, termino)
    }, 1500)
    return () => clearTimeout(t)
  }, [filtros.q, visibles.length, estado])

  const hayOfertas = productos.some((p) => p.precio_final < p.precio && p.disponible)

  // ---------- Detalle ----------
  const idDetalle = productoDeRuta(hash)
  const formPedidoAbierto = hash.startsWith('#/pedido')
  const detalle = idDetalle ? productos.find((p) => p.id === idDetalle) : null
  const relacionados = useMemo(() => {
    if (!detalle) return []
    const mismos = productos.filter(
      (p) => p.id !== detalle.id && p.disponible && p.categorias?.some((c) => detalle.categorias?.includes(c))
    )
    return mismos.slice(0, 4)
  }, [detalle, productos])

  // Si el detalle se abrió desde el catálogo, cerrar = botón "atrás" del navegador.
  // Si entraron por un enlace directo, cerrar lleva al inicio.
  const abiertoDesdeDentro = useRef(false)
  const hashAnterior = useRef(hash)
  useEffect(() => {
    const modal = idDetalle || formPedidoAbierto
    const anteriorEraModal = productoDeRuta(hashAnterior.current) || hashAnterior.current.startsWith('#/pedido')
    if (modal && hashAnterior.current !== hash && !anteriorEraModal) abiertoDesdeDentro.current = true
    if (!modal) abiertoDesdeDentro.current = false
    hashAnterior.current = hash
  }, [hash, idDetalle, formPedidoAbierto])

  const cerrarDetalle = useCallback(() => {
    if (abiertoDesdeDentro.current) window.history.back()
    else irA('#/')
  }, [])

  // ---------- Cotización ----------
  const itemsCot = useMemo(
    () =>
      cot.items
        .map((x) => ({ ...x, producto: productos.find((p) => p.id === x.id) }))
        .filter((x) => x.producto && x.producto.disponible),
    [cot.items, productos]
  )
  const idsEnLista = useMemo(() => new Set(itemsCot.map((x) => x.producto.id)), [itemsCot])
  const piezas = itemsCot.reduce((s, x) => s + x.cantidad, 0)

  const agregar = useCallback(
    (p, cantidad = 1, opciones = {}) => {
      cot.agregar(p.id, cantidad, opciones)
      avisar(`Agregado a tu cotización: ${p.nombre}`)
    },
    [cot, avisar]
  )

  const cerrarCajon = useCallback(() => setCajonAbierto(false), [])

  // ---------- Animaciones (respetan "reducir movimiento" del sistema) ----------
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero > *', { y: 24, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' })
      })
      return () => mm.revert()
    },
    { scope: contenedor }
  )

  useGSAP(
    () => {
      if (estado !== 'listo') return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.grid-catalogo .tarjeta', {
          y: 30,
          autoAlpha: 0,
          duration: 0.5,
          stagger: { each: 0.05, amount: 0.6 },
          ease: 'power3.out',
          clearProps: 'all',
        })
      })
      return () => mm.revert()
    },
    { scope: contenedor, dependencies: [estado, filtros.cat, filtros.orden, filtros.ofertas], revertOnUpdate: true }
  )

  return (
    <div ref={contenedor} className="sitio">
      <a href="#catalogo" className="saltar">Saltar al catálogo</a>

      {config.aviso && (
        <div className="aviso-barra" role="note">
          {config.aviso.enlace ? (
            <a href={config.aviso.enlace} onClick={() => registrar('aviso')}>{config.aviso.texto}</a>
          ) : (
            <span>{config.aviso.texto}</span>
          )}
        </div>
      )}

      {/* ---------- Barra superior ---------- */}
      <header className="barra">
        <div className="barra-interior">
          <a href="#/" className="barra-marca" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <img src="/logo.webp" alt={NEGOCIO} width="44" height="44" />
            <span>{NEGOCIO}</span>
          </a>

          <label className="buscador">
            <IcoBuscar />
            <span className="sr">Buscar productos</span>
            <input
              type="search"
              placeholder="Buscar productos…"
              value={filtros.q}
              onChange={(e) => poner({ q: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}
            />
            {filtros.q && (
              <button className="buscador-limpiar" onClick={() => poner({ q: '' })} aria-label="Borrar búsqueda">
                <IcoCerrar width={16} />
              </button>
            )}
          </label>

          <button className="btn-cotizacion" onClick={() => setCajonAbierto(true)} aria-label={`Mi cotización, ${piezas} piezas`}>
            <IcoLista />
            <span className="btn-cotizacion-texto">Cotización</span>
            {piezas > 0 && <span className="contador">{piezas}</span>}
          </button>
        </div>
      </header>

      {/* ---------- Portada ---------- */}
      <section className="hero">
        <img className="hero-logo" src="/logo.webp" alt="" width="600" height="600" />
        <p className="hero-etiqueta">{HERO.etiqueta}</p>
        <h1>{HERO.titulo}</h1>
        <p className="hero-sub">{HERO.subtitulo}</p>
        <div className="hero-botones">
          <a href="#catalogo" className="btn btn-primario btn-grande">Ver catálogo</a>
          <a href="#/pedido" className="btn btn-contorno btn-grande" onClick={() => marcarOrigenPedido('portada')}>
            Pedido personalizado
          </a>
        </div>
      </section>

      {/* ---------- Catálogo ---------- */}
      <main id="catalogo" className="catalogo">
        <div className="catalogo-cabecera">
          <h2 className="titulo-seccion">Catálogo</h2>
          {estado === 'listo' && (
            <p className="conteo">
              {visibles.length} producto{visibles.length === 1 ? '' : 's'}
              {activos && (
                <button className="btn-texto" onClick={limpiar}>Quitar filtros</button>
              )}
            </p>
          )}
        </div>

        {estado !== 'error' && (
          <div className="controles">
            <div className="chips" role="group" aria-label="Categorías">
              {['TODOS', ...categorias].map((c) => (
                <button
                  key={c}
                  className={c === filtros.cat ? 'chip activo' : 'chip'}
                  aria-pressed={c === filtros.cat}
                  onClick={() => {
                    poner({ cat: c })
                    if (c !== 'TODOS' && c !== filtros.cat) registrar('filtro', 0, c)
                  }}
                >
                  {c === 'TODOS' ? 'Todos' : c}
                </button>
              ))}
              {hayOfertas && (
                <button
                  className={filtros.ofertas ? 'chip chip-oferta activo' : 'chip chip-oferta'}
                  aria-pressed={filtros.ofertas}
                  onClick={() => {
                    if (!filtros.ofertas) registrar('filtro', 0, '% Ofertas')
                    poner({ ofertas: !filtros.ofertas })
                  }}
                >
                  % Ofertas
                </button>
              )}
            </div>
            <label className="ordenar">
              <span>Ordenar</span>
              <select value={filtros.orden} onChange={(e) => poner({ orden: e.target.value })}>
                {Object.entries(ORDENES).map(([k, o]) => (
                  <option key={k} value={k}>{o.nombre}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {estado === 'cargando' && (
          <>
            {lento && <PantallaImprimiendo intentoAuto={intentoAuto} />}
            <div className="grid">
              {Array.from({ length: 8 }, (_, i) => <TarjetaEsqueleto key={i} />)}
            </div>
          </>
        )}

        {estado === 'error' && (
          <div className="vacio">
            <p className="vacio-titulo">No pudimos cargar el catálogo</p>
            <p>Revisa tu conexión o intenta de nuevo en unos segundos.</p>
            <div className="vacio-botones">
              <button className="btn btn-primario" onClick={() => { setEstado('cargando'); setIntentoAuto(0); setIntento((n) => n + 1) }}>
                Reintentar
              </button>
              <a className="btn btn-contorno" href={perfilInstagram()} target="_blank" rel="noreferrer">
                Ver nuestro Instagram
              </a>
            </div>
          </div>
        )}

        {estado === 'listo' && visibles.length === 0 && (
          <div className="vacio">
            <p className="vacio-titulo">No encontramos productos{filtros.q ? ` para "${filtros.q}"` : ''}</p>
            <p>¿Buscas algo específico? Lo podemos imprimir a pedido.</p>
            <div className="vacio-botones">
              <button className="btn btn-contorno" onClick={limpiar}>Ver todo el catálogo</button>
              <a className="btn btn-primario" href="#/pedido" onClick={() => marcarOrigenPedido('búsqueda sin resultados')}>Pedir a medida</a>
              {config.vitrina && filtros.q.trim() && (
                <a
                  className="btn btn-contorno"
                  href={buscarEnMakerWorld(filtros.q)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => registrar('externo_busqueda', 0, filtros.q)}
                >
                  Buscar "{filtros.q.trim()}" en MakerWorld ↗
                </a>
              )}
            </div>
          </div>
        )}

        {estado === 'listo' && visibles.length > 0 && (
          <div className="grid grid-catalogo">
            {visibles.map((p) => (
              <Tarjeta key={p.id} p={p} paleta={paleta} enLista={idsEnLista.has(p.id)} alAgregar={agregar} />
            ))}
          </div>
        )}
      </main>

      {config.vitrina && <Vitrina vitrina={config.vitrina} />}

      <Trabajos trabajos={trabajos} />

      {/* ---------- Cómo funciona ---------- */}
      <section className="seccion" aria-labelledby="como-titulo">
        <h2 id="como-titulo" className="titulo-seccion">Cómo pedir</h2>
        <ol className="pasos">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="paso">
              <span className="paso-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{paso.titulo}</h3>
              <p>{paso.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Personalizado ---------- */}
      <section className="seccion">
        <div className="banda">
          <div>
            <h2>¿Tienes una idea?</h2>
            <p>Mándanos una foto, un boceto o las medidas, y te cotizamos una pieza hecha a tu medida.</p>
          </div>
          <div className="banda-botones">
            <a href="#/pedido" className="btn btn-primario btn-grande" onClick={() => marcarOrigenPedido('sección ¿Tienes una idea?')}>
              Cotizar mi idea
            </a>
            <a
              href={linkWhatsApp(MENSAJE_PERSONALIZADO)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-wa btn-grande"
              onClick={() => registrar('wa_general', 0, 'sección ¿Tienes una idea?')}
            >
              <IcoWhatsApp /> WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ---------- Preguntas frecuentes ---------- */}
      <section className="seccion seccion-estrecha" aria-labelledby="faq-titulo">
        <h2 id="faq-titulo" className="titulo-seccion">Preguntas frecuentes</h2>
        <div className="faq">
          {PREGUNTAS.map((q) => (
            <details key={q.p}>
              <summary>{q.p}</summary>
              <p>{q.r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Pie ---------- */}
      <footer className="pie">
        <div className="pie-interior">
          <div className="pie-marca">
            <img src="/logo.webp" alt="" width="56" height="56" />
            <div>
              <b>{NEGOCIO}</b>
              <p>Impresión 3D en Guatemala</p>
            </div>
          </div>
          <div className="pie-redes">
            <a href={linkWhatsApp('Hola, tengo una consulta.')} target="_blank" rel="noreferrer" onClick={() => registrar('wa_general', 0, 'pie de página')}>
              <IcoWhatsApp /> WhatsApp
            </a>
            <a href={perfilInstagram()} target="_blank" rel="noreferrer"><IcoInstagram /> @{INSTAGRAM}</a>
          </div>
        </div>
        <p className="pie-copy">© {new Date().getFullYear()} {NEGOCIO}</p>
      </footer>

      {/* ---------- Flotantes ---------- */}
      <a
        className="fab-wa"
        href={linkWhatsApp('Hola, tengo una consulta.')}
        target="_blank"
        rel="noreferrer"
        aria-label="Escríbenos por WhatsApp"
        onClick={() => registrar('wa_general', 0, 'botón flotante')}
      >
        <IcoWhatsApp width={28} height={28} />
      </a>

      {detalle && (
        <Detalle
          p={detalle}
          paleta={paleta}
          relacionados={relacionados}
          enLista={idsEnLista.has(detalle.id)}
          alAgregar={agregar}
          alCerrar={cerrarDetalle}
          avisar={avisar}
        />
      )}
      {idDetalle && !detalle && estado === 'listo' && (
        <div className="modal-fondo" onMouseDown={() => irA('#/')}>
          <div className="vacio modal-chico">
            <p className="vacio-titulo">Este producto ya no está disponible</p>
            <button className="btn btn-primario" onClick={() => irA('#/')}>Ver catálogo</button>
          </div>
        </div>
      )}

      {formPedidoAbierto && <FormPedido alCerrar={cerrarDetalle} />}

      <Cotizacion
        abierta={cajonAbierto}
        items={itemsCot}
        cambiar={cot.cambiar}
        quitar={cot.quitar}
        vaciar={cot.vaciar}
        alCerrar={cerrarCajon}
        avisar={avisar}
      />

      <div className="toast" role="status" aria-live="polite">
        {aviso && <span key={aviso.id}>{aviso.texto}</span>}
      </div>
    </div>
  )
}
