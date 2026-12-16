import { useEffect, useRef, useState } from 'react'
import Galeria from '../Galeria.jsx'
import Tarjeta, { Precio, PrecioCantidad, PromoHasta, Insignias } from './Tarjeta.jsx'
import {
  linkWhatsApp,
  mensajeProducto,
  abrirInstagramConMensaje,
  enlaceProducto,
  quetzales,
  tieneDescuento,
  precioUnitario,
} from '../lib/formato.js'
import { registrar } from '../lib/estadisticas.js'
import { partesDe, textoColores } from '../lib/colores.js'
import { IcoCerrar, IcoWhatsApp, IcoInstagram, IcoCompartir, IcoMas, IcoMenos, IcoCheck } from './Iconos.jsx'
import { NEGOCIO } from '../config.js'

const MAX_TEXTO = 40

export default function Detalle({ p, paleta, relacionados, enLista, alAgregar, alCerrar, avisar }) {
  const [cantidad, setCantidad] = useState(1)
  const [eleccion, setEleccion] = useState({}) // { Esfera: 'Rojo', Letras: 'Blanco' }
  const [texto, setTexto] = useState('')
  const [faltan, setFaltan] = useState(false)
  const panel = useRef(null)
  const campoTexto = useRef(null)

  const partes = partesDe(p)
  const faltaParte = partes.find((pt) => !eleccion[pt.parte])
  const color = textoColores(partes, eleccion)
  const pideTexto = Boolean(p.personalizable)
  const opciones = { color, texto: texto.trim() }
  const completo = !faltaParte && (!pideTexto || texto.trim())

  // Título de la pestaña, bloqueo de scroll, Esc para cerrar y foco al abrir
  useEffect(() => {
    const tituloAntes = document.title
    document.title = `${p.nombre} | ${NEGOCIO}`
    document.body.classList.add('sin-scroll')
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    panel.current?.focus({ preventScroll: true })
    return () => {
      document.title = tituloAntes
      document.body.classList.remove('sin-scroll')
      window.removeEventListener('keydown', tecla)
    }
  }, [p, alCerrar])

  useEffect(() => {
    setCantidad(1)
    // Si una parte tiene un solo color posible, queda elegido
    setEleccion(Object.fromEntries(partesDe(p).filter((pt) => pt.colores.length === 1).map((pt) => [pt.parte, pt.colores[0]])))
    setTexto('')
    setFaltan(false)
    panel.current?.parentElement?.scrollTo({ top: 0 })
    registrar('vista', p.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.id, JSON.stringify(p.colores_partes ?? p.colores)])

  // Antes de pedir: si falta el color o el texto, se marca y no se continúa
  function validar(e) {
    if (completo) return true
    e?.preventDefault()
    setFaltan(true)
    if (pideTexto && !texto.trim()) campoTexto.current?.focus()
    avisar(
      faltaParte
        ? partes.length > 1 ? `Elige el color de: ${faltaParte.parte}` : 'Elige un color primero'
        : `Escribe ${(p.texto_etiqueta || 'el texto').toLowerCase()} primero`
    )
    return false
  }

  async function compartir() {
    const url = enlaceProducto(p)
    try {
      if (navigator.share) {
        await navigator.share({ title: p.nombre, text: `${p.nombre} - ${NEGOCIO}`, url })
        registrar('compartir', p.id)
        return
      }
      await navigator.clipboard.writeText(url)
      avisar('Enlace copiado')
      registrar('compartir', p.id)
    } catch {
      /* el usuario canceló */
    }
  }

  async function porInstagram() {
    if (!validar()) return
    registrar('instagram', p.id)
    const copiado = await abrirInstagramConMensaje(mensajeProducto(p, cantidad, opciones))
    avisar(copiado ? 'Mensaje copiado: pégalo en el chat de Instagram' : 'Escríbenos el nombre del producto en Instagram')
  }

  function aCotizacion() {
    if (!validar()) return
    alAgregar(p, cantidad, opciones)
    if (pideTexto) setTexto('') // listo para agregar otro con un nombre distinto
  }

  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="modal-detalle" role="dialog" aria-modal="true" aria-labelledby="detalle-titulo" tabIndex={-1} ref={panel}>
        <button className="modal-cerrar" onClick={alCerrar} aria-label="Cerrar">
          <IcoCerrar />
        </button>

        <div className="detalle">
          <div className="detalle-galeria">
            <Galeria fotos={p.fotos} nombre={p.nombre} />
            <Insignias p={p} />
          </div>

          <div className="detalle-info">
            {p.categorias?.length > 0 && (
              <div className="chips-cat">
                {p.categorias.map((c) => (
                  <span key={c} className="chip-cat">{c}</span>
                ))}
              </div>
            )}
            <h2 id="detalle-titulo">{p.nombre}</h2>
            <Precio p={p} grande />
            {tieneDescuento(p) && <p className="ahorro">Ahorras {quetzales(p.precio - p.precio_final)}</p>}
            <PromoHasta p={p} />
            <PrecioCantidad p={p} />

            {p.descripcion && <p className="detalle-desc">{p.descripcion}</p>}

            <dl className="ficha">
              {p.material && (
                <div>
                  <dt>Material</dt>
                  <dd>{p.material}</dd>
                </div>
              )}
              {p.dimensiones && (
                <div className="ficha-ancha">
                  <dt>Medidas</dt>
                  <dd>{p.dimensiones}</dd>
                </div>
              )}
              <div>
                <dt>Estado</dt>
                <dd className={p.disponible ? 'ok' : 'no'}>{p.disponible ? 'Disponible' : 'Agotado'}</dd>
              </div>
            </dl>

            {p.disponible ? (
              <>
                {partes.map((pt) => {
                  const elegido = eleccion[pt.parte]
                  const titulo = partes.length > 1 ? `Color de ${pt.parte.toLowerCase()}` : 'Color'
                  return (
                    <fieldset key={pt.parte} className={faltan && !elegido ? 'opcion falta' : 'opcion'}>
                      <legend>
                        {titulo}
                        {elegido && <span className="opcion-valor">: {elegido}</span>}
                      </legend>
                      <div className="colores">
                        {pt.colores.map((c) => (
                          <button
                            key={c}
                            type="button"
                            className={c === elegido ? 'color activo' : 'color'}
                            onClick={() => setEleccion((prev) => ({ ...prev, [pt.parte]: c }))}
                            aria-pressed={c === elegido}
                            aria-label={`${titulo}: ${c}`}
                            title={c}
                          >
                            <span className="color-muestra" style={{ background: paleta.hex(p.material, c) }}>
                              {c === elegido && <IcoCheck width={16} height={16} />}
                            </span>
                            <span className="color-nombre">{c}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )
                })}

                {pideTexto && (
                  <label className={faltan && !texto.trim() ? 'opcion falta' : 'opcion'}>
                    <span className="opcion-titulo">{p.texto_etiqueta || 'Texto personalizado'}</span>
                    <input
                      ref={campoTexto}
                      className="campo"
                      value={texto}
                      onChange={(e) => setTexto(e.target.value.slice(0, MAX_TEXTO))}
                      placeholder="Ej. Sofía"
                      maxLength={MAX_TEXTO}
                    />
                    <span className="opcion-ayuda">{texto.length}/{MAX_TEXTO} · Revisa bien la ortografía, se imprime tal cual.</span>
                  </label>
                )}

                <div className="cantidad-fila">
                  <span>Cantidad</span>
                  <div className="cantidad">
                    <button onClick={() => setCantidad((c) => Math.max(1, c - 1))} aria-label="Menos"><IcoMenos /></button>
                    <output aria-live="polite">{cantidad}</output>
                    <button onClick={() => setCantidad((c) => Math.min(99, c + 1))} aria-label="Más"><IcoMas /></button>
                  </div>
                </div>
                {cantidad > 1 && (
                  <p className="total-cantidad">
                    Total: <b>{quetzales(precioUnitario(p, cantidad) * cantidad)}</b>
                    <span> ({quetzales(precioUnitario(p, cantidad))} c/u)</span>
                  </p>
                )}
                {pideTexto && cantidad > 1 && (
                  <p className="opcion-ayuda">¿Cada pieza con un texto distinto? Agrégalas una por una a tu cotización.</p>
                )}

                <div className="detalle-acciones">
                  <a
                    className="btn btn-wa btn-grande"
                    href={linkWhatsApp(mensajeProducto(p, cantidad, opciones))}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => validar(e) && registrar('whatsapp', p.id)}
                  >
                    <IcoWhatsApp /> Pedir por WhatsApp
                  </a>
                  <button className="btn btn-ig btn-grande" onClick={porInstagram}>
                    <IcoInstagram /> Pedir por Instagram
                  </button>
                  <button className="btn btn-secundario btn-grande" onClick={aCotizacion}>
                    <IcoMas /> {enLista ? 'Sumar a mi cotización' : 'Agregar a cotización'}
                  </button>
                </div>
              </>
            ) : (
              <a
                className="btn btn-secundario btn-grande"
                href={linkWhatsApp(`Hola, vi que "${p.nombre}" está agotado. ¿Pueden imprimir otro?`)}
                target="_blank"
                rel="noreferrer"
                onClick={() => registrar('whatsapp', p.id)}
              >
                <IcoWhatsApp /> Preguntar si pueden imprimir otro
              </a>
            )}

            <button className="btn-texto" onClick={compartir}>
              <IcoCompartir /> Compartir producto
            </button>
          </div>
        </div>

        {relacionados.length > 0 && (
          <section className="relacionados">
            <h3 className="titulo-seccion">También te puede gustar</h3>
            <div className="grid grid-compacta">
              {relacionados.map((r) => (
                <Tarjeta key={r.id} p={r} paleta={paleta} enLista={false} alAgregar={(x) => alAgregar(x, 1)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
