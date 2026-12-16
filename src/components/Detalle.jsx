import { useEffect, useRef, useState } from 'react'
import Galeria from '../Galeria.jsx'
import Tarjeta, { Precio, PrecioCantidad, Insignias } from './Tarjeta.jsx'
import {
  linkWhatsApp,
  mensajeProducto,
  abrirInstagramConMensaje,
  enlaceProducto,
  quetzales,
  tieneDescuento,
  precioUnitario,
} from '../lib/formato.js'
import { IcoCerrar, IcoWhatsApp, IcoInstagram, IcoCompartir, IcoMas, IcoMenos } from './Iconos.jsx'
import { NEGOCIO } from '../config.js'

export default function Detalle({ p, relacionados, enLista, alAgregar, alCerrar, avisar }) {
  const [cantidad, setCantidad] = useState(1)
  const panel = useRef(null)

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
    panel.current?.parentElement?.scrollTo({ top: 0 })
  }, [p.id])

  async function compartir() {
    const url = enlaceProducto(p)
    try {
      if (navigator.share) {
        await navigator.share({ title: p.nombre, text: `${p.nombre} - ${NEGOCIO}`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      avisar('Enlace copiado')
    } catch {
      /* el usuario canceló */
    }
  }

  async function porInstagram() {
    const copiado = await abrirInstagramConMensaje(mensajeProducto(p, cantidad))
    avisar(copiado ? 'Mensaje copiado: pégalo en el chat de Instagram' : 'Escríbenos el nombre del producto en Instagram')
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
            {tieneDescuento(p) && (
              <p className="ahorro">Ahorras {quetzales(p.precio - p.precio_final)}</p>
            )}
            <PrecioCantidad p={p} />

            {p.descripcion && <p className="detalle-desc">{p.descripcion}</p>}

            {(p.material || p.dimensiones) && (
              <dl className="ficha">
                {p.material && (
                  <div>
                    <dt>Material</dt>
                    <dd>{p.material}</dd>
                  </div>
                )}
                {p.dimensiones && (
                  <div>
                    <dt>Medidas</dt>
                    <dd>{p.dimensiones}</dd>
                  </div>
                )}
                <div>
                  <dt>Estado</dt>
                  <dd className={p.disponible ? 'ok' : 'no'}>{p.disponible ? 'Disponible' : 'Agotado'}</dd>
                </div>
              </dl>
            )}

            {p.disponible ? (
              <>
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
                <div className="detalle-acciones">
                  <a className="btn btn-wa btn-grande" href={linkWhatsApp(mensajeProducto(p, cantidad))} target="_blank" rel="noreferrer">
                    <IcoWhatsApp /> Pedir por WhatsApp
                  </a>
                  <button className="btn btn-ig btn-grande" onClick={porInstagram}>
                    <IcoInstagram /> Pedir por Instagram
                  </button>
                  <button className="btn btn-secundario btn-grande" onClick={() => alAgregar(p, cantidad)}>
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
                <Tarjeta key={r.id} p={r} enLista={false} alAgregar={(x) => alAgregar(x, 1)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
