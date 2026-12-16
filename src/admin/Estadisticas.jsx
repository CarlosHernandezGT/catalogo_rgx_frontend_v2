import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'

// Contadores anónimos del catálogo: visitas, productos vistos y pedidos iniciados.
export default function Estadisticas({ manejarError }) {
  const [dias, setDias] = useState(30)
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    setDatos(null)
    api(`/estadisticas?dias=${dias}`)
      .then((d) => vivo && setDatos(d))
      .catch((err) => vivo && !manejarError(err) && setError(err.message))
    return () => {
      vivo = false
    }
  }, [dias, manejarError])

  const totales = useMemo(() => {
    const t = { visita: 0, vista: 0, whatsapp: 0, instagram: 0, cotizacion: 0, wa_general: 0, pedido_abrir: 0, pedido_enviar: 0, compartir: 0, aviso: 0 }
    datos?.porDia.forEach((r) => (t[r.tipo] = (t[r.tipo] ?? 0) + r.cantidad))
    return t
  }, [datos])

  // Visitas por día para la gráfica de barras
  const serie = useMemo(() => {
    if (!datos) return []
    const mapa = new Map(datos.porDia.filter((r) => r.tipo === 'visita').map((r) => [r.dia, r.cantidad]))
    const hoy = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' }) + 'T12:00:00')
    return Array.from({ length: datos.dias }, (_, i) => {
      const d = new Date(hoy)
      d.setDate(d.getDate() - (datos.dias - 1 - i))
      const clave = d.toISOString().slice(0, 10)
      return { dia: clave, n: mapa.get(clave) ?? 0 }
    })
  }, [datos])
  const maximo = Math.max(1, ...serie.map((s) => s.n))

  if (error) return <p className="adm-vacio">{error}</p>

  return (
    <section>
      <div className="adm-barra">
        <div className="adm-chips">
          {[7, 30, 90].map((d) => (
            <button key={d} className={dias === d ? 'adm-chip activa' : 'adm-chip'} onClick={() => setDias(d)}>
              Últimos {d} días
            </button>
          ))}
        </div>
      </div>
      <p className="adm-ayuda">
        Contadores anónimos: no se guarda quién visita, solo cuántas veces. Tus pruebas en tu computadora (npm run dev) no se cuentan.
        "Pedidos" cuenta cuántas veces tocaron WhatsApp o Instagram; no todos terminan en una compra. "Pedido personalizado" es enviados / abiertos.
      </p>

      {!datos ? (
        <p className="adm-vacio">Cargando…</p>
      ) : (
        <>
          <div className="adm-stats">
            {[
              ['Visitas', totales.visita],
              ['Productos vistos', totales.vista],
              ['Pedidos por WhatsApp', totales.whatsapp],
              ['Pedidos por Instagram', totales.instagram],
              ['En cotizaciones', totales.cotizacion],
              ['WhatsApp general', totales.wa_general],
              ['Pedido personalizado', `${totales.pedido_enviar} / ${totales.pedido_abrir}`],
              ['Productos compartidos', totales.compartir],
              ['Clics en el aviso', totales.aviso],
            ].map(([n, v]) => (
              <div key={n} className="adm-stat">
                <b>{v}</b>
                <span>{n}</span>
              </div>
            ))}
          </div>

          <div className="adm-grafica" role="img" aria-label="Visitas por día">
            {serie.map((s) => (
              <div key={s.dia} className="adm-barra-dia" title={`${s.dia}: ${s.n} visitas`}>
                <span style={{ height: `${(s.n / maximo) * 100}%` }} />
              </div>
            ))}
          </div>
          <p className="adm-meta adm-grafica-pie">
            <span>{serie[0]?.dia}</span>
            <span>Visitas por día (máx. {maximo})</span>
            <span>{serie.at(-1)?.dia}</span>
          </p>

          <h3 className="adm-subtitulo">Por producto</h3>
          {datos.productos.length === 0 ? (
            <p className="adm-vacio">Aún no hay datos en este periodo.</p>
          ) : (
            <div className="adm-tabla-envoltura">
              <table className="adm-tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Vistas</th>
                    <th>WhatsApp</th>
                    <th>Instagram</th>
                    <th>Cotización</th>
                    <th>Compartido</th>
                    <th title="Pedidos iniciados por cada 100 vistas">Conversión</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.productos.map((p) => {
                    const pedidos = (p.whatsapp ?? 0) + (p.instagram ?? 0) + (p.cotizacion ?? 0)
                    return (
                      <tr key={p.producto_id}>
                        <td>
                          <span className="adm-tabla-prod">
                            {p.foto && <img src={p.foto} alt="" />}
                            {p.nombre}
                          </span>
                        </td>
                        <td>{p.vistas ?? 0}</td>
                        <td>{p.whatsapp ?? 0}</td>
                        <td>{p.instagram ?? 0}</td>
                        <td>{p.cotizacion ?? 0}</td>
                        <td>{p.compartir ?? 0}</td>
                        <td>{p.vistas ? `${Math.round((pedidos / p.vistas) * 100)}%` : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="adm-dos-columnas adm-clics">
            <TablaDetalle
              titulo="De dónde llegan"
              ayuda='Para medir tus propios enlaces agrega ?ref= al final, ej. tu-sitio.com/?ref=bio-instagram o ?ref=qr-bazar.'
              filas={datos.origenes}
              vacio="Sin visitas con origen en este periodo."
            />
            <TablaDetalle titulo="Qué buscan" filas={datos.busquedas} vacio="Nadie ha buscado todavía." />
            <TablaDetalle
              titulo="Búsquedas sin resultados"
              ayuda="Ideas de productos que la gente quiere y no tienes."
              filas={datos.busquedasVacias}
              vacio="Ninguna búsqueda quedó sin resultados."
            />
            <TablaDetalle titulo="Categorías y filtros más usados" filas={datos.filtros} vacio="Nadie ha usado los filtros todavía." />
            <TablaDetalle titulo="Botones de WhatsApp (sin producto)" filas={datos.whatsappGeneral} vacio="Sin clics en este periodo." />
            <TablaDetalle titulo="Desde dónde abren el pedido personalizado" filas={datos.pedidoDesde} vacio="Nadie lo ha abierto todavía." />
            <TablaDetalle
              titulo="Búsquedas en MakerWorld"
              ayuda="Lo que buscan en la vitrina (y los temas que tocan)."
              filas={datos.externoBusquedas}
              vacio="Nadie ha buscado en MakerWorld todavía."
            />
            <TablaDetalle titulo="Modelos recomendados que abren" filas={datos.externoClics} vacio="Sin clics en este periodo." />
          </div>
        </>
      )}
    </section>
  )
}

function TablaDetalle({ titulo, ayuda, filas = [], vacio }) {
  const max = Math.max(1, ...filas.map((f) => f.cantidad))
  return (
    <div>
      <h3 className="adm-subtitulo">{titulo}</h3>
      {ayuda && <p className="adm-ayuda">{ayuda}</p>}
      {filas.length === 0 ? (
        <p className="adm-meta">{vacio}</p>
      ) : (
        <div className="adm-barras-h">
          {filas.map((f) => (
            <div key={f.detalle} className="adm-barra-h">
              <div className="adm-barra-h-texto">
                <span>{f.detalle}</span>
                <b>{f.cantidad}</b>
              </div>
              <div className="adm-barra-h-fondo azul"><span style={{ width: `${(f.cantidad / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
