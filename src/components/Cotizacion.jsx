import { useEffect } from 'react'
import { quetzales, linkWhatsApp, mensajeCotizacion, abrirInstagramConMensaje, precioUnitario, tieneMayoreo } from '../lib/formato.js'
import { IcoCerrar, IcoMas, IcoMenos, IcoBasura, IcoWhatsApp, IcoInstagram, IcoLista } from './Iconos.jsx'

// Panel lateral con la lista de cotización. Se envía todo en un solo mensaje.
export default function Cotizacion({ abierta, items, cambiar, quitar, vaciar, alCerrar, avisar }) {
  useEffect(() => {
    if (!abierta) return
    document.body.classList.add('sin-scroll')
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => {
      document.body.classList.remove('sin-scroll')
      window.removeEventListener('keydown', tecla)
    }
  }, [abierta, alCerrar])

  const total = items.reduce((s, { producto, cantidad }) => s + precioUnitario(producto, cantidad) * cantidad, 0)
  const piezas = items.reduce((s, x) => s + x.cantidad, 0)

  async function porInstagram() {
    const copiado = await abrirInstagramConMensaje(mensajeCotizacion(items))
    avisar(copiado ? 'Lista copiada: pégala en el chat de Instagram' : 'No se pudo copiar la lista')
  }

  return (
    <div className={abierta ? 'cajon-fondo abierto' : 'cajon-fondo'} onMouseDown={(e) => e.target === e.currentTarget && alCerrar()} aria-hidden={!abierta}>
      <aside className="cajon" role="dialog" aria-modal="true" aria-label="Lista de cotización" inert={!abierta}>
        <header className="cajon-cabecera">
          <h2>Mi cotización</h2>
          <button className="btn-icono-simple" onClick={alCerrar} aria-label="Cerrar"><IcoCerrar /></button>
        </header>

        {items.length === 0 ? (
          <div className="cajon-vacio">
            <IcoLista width={40} height={40} />
            <p>Tu lista está vacía.</p>
            <p className="suave">Toca <b>+</b> en un producto para agregarlo y envía todo junto por WhatsApp.</p>
          </div>
        ) : (
          <>
            <ul className="cajon-lista">
              {items.map(({ producto: p, cantidad }) => (
                <li key={p.id} className="cajon-item">
                  <a href={`#/producto/${p.id}`} onClick={alCerrar}>
                    {p.fotos?.[0] ? <img src={p.fotos[0]} alt="" width="64" height="64" /> : <span className="sin-foto mini" />}
                  </a>
                  <div className="cajon-item-info">
                    <p className="cajon-item-nombre">{p.nombre}</p>
                    <p className="suave">
                      {quetzales(precioUnitario(p, cantidad))} c/u
                      {tieneMayoreo(p) && cantidad < (p.cantidad_mayoreo ?? 2) && (
                        <span className="pista-cantidad"> · desde {p.cantidad_mayoreo ?? 2}: {quetzales(p.precio_mayoreo)}</span>
                      )}
                    </p>
                    <div className="cantidad pequena">
                      <button onClick={() => cambiar(p.id, cantidad - 1)} aria-label={`Quitar uno de ${p.nombre}`}><IcoMenos width={16} /></button>
                      <output>{cantidad}</output>
                      <button onClick={() => cambiar(p.id, cantidad + 1)} aria-label={`Agregar uno de ${p.nombre}`}><IcoMas width={16} /></button>
                    </div>
                  </div>
                  <div className="cajon-item-der">
                    <b>{quetzales(precioUnitario(p, cantidad) * cantidad)}</b>
                    <button className="btn-icono-simple peligro" onClick={() => quitar(p.id)} aria-label={`Quitar ${p.nombre}`}>
                      <IcoBasura width={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="cajon-pie">
              <div className="cajon-total">
                <span>{piezas} pieza{piezas === 1 ? '' : 's'}</span>
                <span>Total aprox. <b>{quetzales(total)}</b></span>
              </div>
              <p className="suave pequeno">El precio final se confirma al cotizar (colores, cantidades y entrega).</p>
              <a className="btn btn-wa btn-grande" href={linkWhatsApp(mensajeCotizacion(items))} target="_blank" rel="noreferrer">
                <IcoWhatsApp /> Enviar por WhatsApp
              </a>
              <button className="btn btn-ig btn-grande" onClick={porInstagram}>
                <IcoInstagram /> Enviar por Instagram
              </button>
              <button className="btn-texto" onClick={() => window.confirm('¿Vaciar tu lista de cotización?') && vaciar()}>
                Vaciar lista
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
