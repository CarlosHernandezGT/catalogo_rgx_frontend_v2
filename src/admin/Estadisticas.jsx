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
    const t = { visita: 0, vista: 0, whatsapp: 0, instagram: 0, cotizacion: 0 }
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
        "Pedidos" cuenta cuántas veces tocaron WhatsApp o Instagram; no todos terminan en una compra.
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
                        <td>{p.vistas ? `${Math.round((pedidos / p.vistas) * 100)}%` : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}
