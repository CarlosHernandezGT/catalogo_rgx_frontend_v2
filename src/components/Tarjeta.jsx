import { quetzales, linkWhatsApp, mensajeProducto, tieneDescuento, etiquetaDescuento, tieneMayoreo } from '../lib/formato.js'
import { IcoMas, IcoCheck, IcoWhatsApp } from './Iconos.jsx'

export function Precio({ p, grande = false }) {
  return (
    <p className={grande ? 'precio precio-grande' : 'precio'}>
      {tieneDescuento(p) && <s className="precio-viejo">{quetzales(p.precio)}</s>}
      <span className="precio-final">{quetzales(p.precio_final)}</span>
    </p>
  )
}

export function PrecioCantidad({ p }) {
  if (!tieneMayoreo(p)) return null
  return (
    <p className="precio-cantidad">
      Desde {p.cantidad_mayoreo ?? 2}: <b>{quetzales(p.precio_mayoreo)} c/u</b>
    </p>
  )
}

export function Insignias({ p }) {
  return (
    <div className="insignias">
      {!p.disponible && <span className="insignia agotada">Agotado</span>}
      {p.disponible && tieneDescuento(p) && <span className="insignia oferta">{etiquetaDescuento(p)}</span>}
    </div>
  )
}

export default function Tarjeta({ p, enLista, alAgregar }) {
  const [foto1, foto2] = p.fotos ?? []
  const href = `#/producto/${p.id}`

  return (
    <article className={p.disponible ? 'tarjeta' : 'tarjeta tarjeta-agotada'}>
      <a href={href} className="tarjeta-foto" aria-label={`Ver ${p.nombre}`}>
        {foto1 ? (
          <img src={foto1} alt={p.nombre} loading="lazy" decoding="async" width="800" height="800" />
        ) : (
          <div className="sin-foto">Sin foto</div>
        )}
        {foto2 && <img className="foto-hover" src={foto2} alt="" loading="lazy" decoding="async" width="800" height="800" />}
        <Insignias p={p} />
      </a>

      <div className="tarjeta-info">
        {p.categorias?.length > 0 && <p className="tarjeta-cat">{p.categorias.join(' · ')}</p>}
        <h3>
          <a href={href}>{p.nombre}</a>
        </h3>
        {(p.material || p.dimensiones) && (
          <p className="tarjeta-meta">{[p.material, p.dimensiones].filter(Boolean).join(' · ')}</p>
        )}
        <Precio p={p} />
        <PrecioCantidad p={p} />

        {p.disponible ? (
          <div className="tarjeta-acciones">
            <a
              className="btn btn-wa"
              href={linkWhatsApp(mensajeProducto(p))}
              target="_blank"
              rel="noreferrer"
            >
              <IcoWhatsApp /> Pedir
            </a>
            <button
              className={enLista ? 'btn btn-icono en-lista' : 'btn btn-icono'}
              onClick={() => alAgregar(p)}
              aria-label={enLista ? `${p.nombre} ya está en tu lista; agregar otro` : `Agregar ${p.nombre} a la cotización`}
              title={enLista ? 'En tu lista (toca para sumar uno)' : 'Agregar a cotización'}
            >
              {enLista ? <IcoCheck /> : <IcoMas />}
            </button>
          </div>
        ) : (
          <p className="nota-agotado">Pregúntanos si podemos imprimir otro.</p>
        )}
      </div>
    </article>
  )
}

export function TarjetaEsqueleto() {
  return (
    <div className="tarjeta esqueleto" aria-hidden>
      <div className="esq-foto" />
      <div className="tarjeta-info">
        <div className="esq-linea corta" />
        <div className="esq-linea" />
        <div className="esq-linea media" />
        <div className="esq-boton" />
      </div>
    </div>
  )
}
