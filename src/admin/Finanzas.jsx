import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import FormVenta, { METODOS } from './FormVenta.jsx'
import { hoyInput } from './fechas.js'

const q = (n) => `Q${(Number(n) || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const nombreMetodo = Object.fromEntries(METODOS)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

// ---------- Periodos ----------
function periodo(clave) {
  const hoy = hoyInput()
  const [a, m] = hoy.split('-').map(Number)
  const dosDig = (n) => String(n).padStart(2, '0')
  const finDeMes = (anio, mes) => `${anio}-${dosDig(mes)}-${dosDig(new Date(anio, mes, 0).getDate())}`
  if (clave === 'mes') return [`${a}-${dosDig(m)}-01`, hoy]
  if (clave === 'mes_pasado') {
    const [aa, mm] = m === 1 ? [a - 1, 12] : [a, m - 1]
    return [`${aa}-${dosDig(mm)}-01`, finDeMes(aa, mm)]
  }
  if (clave === 'anio') return [`${a}-01-01`, hoy]
  if (clave === '30') {
    const d = new Date(`${hoy}T12:00:00`)
    d.setDate(d.getDate() - 29)
    return [d.toISOString().slice(0, 10), hoy]
  }
  return null
}
const PERIODOS = [
  ['mes', 'Este mes'],
  ['mes_pasado', 'Mes pasado'],
  ['30', 'Últimos 30 días'],
  ['anio', 'Este año'],
  ['otro', 'Elegir fechas'],
]

// ---------- Exportar a CSV (se abre en Excel o Google Sheets) ----------
function descargarCsv(nombre, filas) {
  const celda = (v) => {
    const t = String(v ?? '')
    return /[",;\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  const csv = '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Finanzas({ productos, ajustes, alGuardarAjuste, avisar, manejarError }) {
  const [vista, setVista] = useState('resumen')
  const [clavePeriodo, setClavePeriodo] = useState('mes')
  const [fechas, setFechas] = useState(periodo('mes'))
  const [version, setVersion] = useState(0) // sube al guardar algo, para recargar
  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  function elegirPeriodo(clave) {
    setClavePeriodo(clave)
    if (clave !== 'otro') setFechas(periodo(clave))
  }

  const ctx = { desde: fechas[0], hasta: fechas[1], version, recargar, avisar, manejarError }

  return (
    <section>
      <Saldo version={version} recargar={recargar} avisar={avisar} manejarError={manejarError} />

      <div className="adm-finanzas-cabeza">
        <div className="adm-chips">
          {[['resumen', 'Resumen'], ['ventas', 'Ventas'], ['gastos', 'Gastos'], ['movimientos', 'Ingresos y retiros']].map(([k, n]) => (
            <button key={k} className={vista === k ? 'adm-chip activa' : 'adm-chip'} onClick={() => setVista(k)}>{n}</button>
          ))}
        </div>
        <div className="adm-periodo">
          <select value={clavePeriodo} onChange={(e) => elegirPeriodo(e.target.value)} aria-label="Periodo">
            {PERIODOS.map(([k, n]) => (
              <option key={k} value={k}>{n}</option>
            ))}
          </select>
          {clavePeriodo === 'otro' && (
            <>
              <input type="date" value={fechas[0]} onChange={(e) => setFechas([e.target.value, fechas[1]])} aria-label="Desde" />
              <input type="date" value={fechas[1]} onChange={(e) => setFechas([fechas[0], e.target.value])} aria-label="Hasta" />
            </>
          )}
        </div>
      </div>

      {vista === 'resumen' && <Resumen {...ctx} />}
      {vista === 'ventas' && (
        <Ventas {...ctx} productos={productos} motivos={ajustes.motivos_precio ?? ['Familia', 'Amigo', 'Otro']} alGuardarAjuste={alGuardarAjuste} />
      )}
      {vista === 'gastos' && <Gastos {...ctx} categorias={ajustes.categorias_gasto ?? []} alGuardarAjuste={alGuardarAjuste} />}
      {vista === 'movimientos' && <Movimientos {...ctx} />}
    </section>
  )
}

// ---------- Saldo actual (tu dinero hoy; no depende del periodo) ----------
const ICONO_MOV = { venta: '＋', ingreso: '＋', gasto: '−', retiro: '−' }
const NOMBRE_MOV = { venta: 'Venta', ingreso: 'Ingreso', gasto: 'Gasto', retiro: 'Retiro' }

function Saldo({ version, recargar, avisar, manejarError }) {
  const [s, setS] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null) // 'ingreso' | 'retiro' | 'inicial'
  const [verDetalle, setVerDetalle] = useState(false)

  useEffect(() => {
    let vivo = true
    api('/finanzas/saldo')
      .then((d) => vivo && setS(d))
      .catch((err) => vivo && !manejarError(err) && setError(err.message))
    return () => {
      vivo = false
    }
  }, [version, manejarError])

  if (error) return <div className="adm-saldo"><p className="adm-error">No se pudo cargar el saldo: {error}</p></div>
  if (!s) return <div className="adm-saldo cargando"><span>Saldo actual</span><b>…</b></div>

  const cerrar = () => setForm(null)
  const guardado = (msg) => {
    setForm(null)
    avisar(msg)
    recargar()
  }

  return (
    <div className={s.saldo < 0 ? 'adm-saldo negativo' : 'adm-saldo'}>
      <div className="adm-saldo-cabeza">
        <div>
          <span className="adm-saldo-etiqueta">Saldo actual</span>
          <b className="adm-saldo-monto">{q(s.saldo)}</b>
          <span className="adm-saldo-hoy">
            Hoy: <em className="entra">+{q(s.hoy.entro)}</em> <em className="sale">−{q(s.hoy.salio)}</em>
          </span>
        </div>
        <div className="adm-saldo-botones">
          <button className="adm-btn primario" onClick={() => setForm('ingreso')}>+ Ingreso</button>
          <button className="adm-btn" onClick={() => setForm('retiro')}>− Retiro</button>
          <button className="adm-btn" onClick={() => setForm('inicial')}>Saldo inicial</button>
        </div>
      </div>

      <button className="adm-saldo-toggle" onClick={() => setVerDetalle(!verDetalle)} aria-expanded={verDetalle}>
        {verDetalle ? '▾' : '▸'} Cómo se calcula y últimos movimientos
      </button>

      {verDetalle && (
        <div className="adm-dos-columnas adm-saldo-detalle">
          <table className="adm-tabla">
            <tbody>
              <tr>
                <td>Saldo inicial{s.inicial.fecha ? ` (${s.inicial.fecha})` : ''}</td>
                <td>{q(s.inicial.monto)}</td>
              </tr>
              <tr><td>+ Ventas</td><td className="entra">{q(s.ventas)}</td></tr>
              <tr><td>− Gastos</td><td className="sale">{q(s.gastos)}</td></tr>
              <tr><td>+ Otros ingresos</td><td className="entra">{q(s.ingresos)}</td></tr>
              <tr><td>− Retiros</td><td className="sale">{q(s.retiros)}</td></tr>
              <tr className="total"><td>= Saldo actual</td><td>{q(s.saldo)}</td></tr>
            </tbody>
          </table>
          <div>
            {s.ultimos.length === 0 ? (
              <p className="adm-vacio">Todavía no hay movimientos.</p>
            ) : (
              <ul className="adm-ultimos">
                {s.ultimos.map((m) => (
                  <li key={`${m.tipo}${m.id}`} className={m.monto < 0 ? 'sale' : 'entra'}>
                    <span className="adm-ultimos-icono" aria-hidden>{ICONO_MOV[m.tipo]}</span>
                    <span className="adm-ultimos-texto">
                      {m.descripcion}
                      <small>{NOMBRE_MOV[m.tipo]} · {m.fecha}</small>
                    </span>
                    <b>{m.monto < 0 ? '−' : '+'}{q(Math.abs(m.monto))}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {!s.inicial.fecha && s.inicial.monto === 0 && (
        <p className="adm-ayuda">
          Tip: pon tu <b>saldo inicial</b> (el dinero que tienes hoy) para que este número sea exacto. Mientras tanto se calcula con todo lo registrado desde el inicio.
        </p>
      )}

      {(form === 'ingreso' || form === 'retiro') && (
        <FormMovimiento tipo={form} alCerrar={cerrar} alGuardar={() => guardado(form === 'ingreso' ? 'Ingreso registrado' : 'Retiro registrado')} manejarError={manejarError} />
      )}
      {form === 'inicial' && <FormSaldoInicial inicial={s.inicial} alCerrar={cerrar} alGuardar={() => guardado('Saldo inicial guardado')} manejarError={manejarError} />}
    </div>
  )
}

function useEscape(alCerrar) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])
}

function FormMovimiento({ tipo, movimiento, alCerrar, alGuardar, manejarError }) {
  const [f, setF] = useState(movimiento ?? { tipo, fecha: hoyInput(), descripcion: '', monto: '', notas: '' })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const poner = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }))
  useEscape(alCerrar)
  const esRetiro = f.tipo === 'retiro'

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      if (movimiento) await api(`/movimientos/${movimiento.id}`, { metodo: 'PUT', cuerpo: f })
      else await api('/movimientos', { metodo: 'POST', cuerpo: f })
      alGuardar()
    } catch (err) {
      if (!manejarError(err)) setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal" onSubmit={guardar}>
        <h2>{movimiento ? 'Editar movimiento' : esRetiro ? 'Registrar retiro' : 'Registrar ingreso'}</h2>
        <p className="adm-ayuda">
          {esRetiro
            ? 'Dinero que sacas para ti o para algo que no es del negocio. Las compras del negocio van en Gastos.'
            : 'Dinero que entra por otro lado que no es una venta del catálogo (un trabajo de soporte, un aporte tuyo, un regalo…).'}
        </p>
        {movimiento && (
          <label>
            Tipo
            <select value={f.tipo} onChange={poner('tipo')}>
              <option value="ingreso">Ingreso</option>
              <option value="retiro">Retiro</option>
            </select>
          </label>
        )}
        <label>
          Descripción
          <input value={f.descripcion} onChange={poner('descripcion')} required maxLength={200} autoFocus
            placeholder={esRetiro ? 'Ej. Retiro para gastos personales' : 'Ej. Pago por reparación de PCs'} />
        </label>
        <div className="adm-fila">
          <label>
            Monto (Q)
            <input type="number" min="0.01" step="0.01" value={f.monto} onChange={poner('monto')} required />
          </label>
          <label>
            Fecha
            <input type="date" value={f.fecha} max={hoyInput()} onChange={poner('fecha')} required />
          </label>
        </div>
        <label>
          Notas (opcional)
          <textarea rows={2} value={f.notas ?? ''} onChange={poner('notas')} maxLength={500} />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </div>
  )
}

function FormSaldoInicial({ inicial, alCerrar, alGuardar, manejarError }) {
  const [f, setF] = useState({ monto: inicial.monto || '', fecha: inicial.fecha ?? hoyInput() })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  useEscape(alCerrar)

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      await api('/finanzas/saldo-inicial', { metodo: 'PUT', cuerpo: { monto: Number(f.monto || 0), fecha: f.fecha || null } })
      alGuardar()
    } catch (err) {
      if (!manejarError(err)) setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal" onSubmit={guardar}>
        <h2>Saldo inicial</h2>
        <p className="adm-ayuda">
          Cuenta tu dinero (efectivo + banco) y ponlo aquí con la fecha. Desde ese día el saldo suma ventas e ingresos y resta gastos y retiros.
          Ponlo al <b>inicio del día</b>: lo que vendas o gastes ese mismo día ya se cuenta aparte.
        </p>
        <div className="adm-fila">
          <label>
            Monto (Q)
            <input type="number" step="0.01" value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} required autoFocus />
          </label>
          <label>
            Desde el día
            <input type="date" value={f.fecha} max={hoyInput()} onChange={(e) => setF({ ...f, fecha: e.target.value })} required />
          </label>
        </div>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </div>
  )
}

// ---------- Ingresos y retiros ----------
function Movimientos({ desde, hasta, version, recargar, avisar, manejarError }) {
  const [datos, setDatos] = useState(null)
  const [editando, setEditando] = useState(null) // 'ingreso' | 'retiro' | movimiento

  useEffect(() => {
    let vivo = true
    setDatos(null)
    api(`/movimientos?desde=${desde}&hasta=${hasta}`)
      .then((d) => vivo && setDatos(d.movimientos))
      .catch((err) => vivo && !manejarError(err) && avisar(err.message, true))
    return () => {
      vivo = false
    }
  }, [desde, hasta, version, avisar, manejarError])

  async function borrar(m) {
    if (!window.confirm(`¿Eliminar "${m.descripcion}" (${q(m.monto)})?`)) return
    try {
      await api(`/movimientos/${m.id}`, { metodo: 'DELETE' })
      avisar('Movimiento eliminado')
      recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  const entra = (datos ?? []).filter((m) => m.tipo === 'ingreso').reduce((s, m) => s + m.monto, 0)
  const sale = (datos ?? []).filter((m) => m.tipo === 'retiro').reduce((s, m) => s + m.monto, 0)

  return (
    <div>
      <div className="adm-barra">
        <div className="adm-botones">
          <button className="adm-btn primario" onClick={() => setEditando('ingreso')}>+ Ingreso</button>
          <button className="adm-btn" onClick={() => setEditando('retiro')}>− Retiro</button>
        </div>
      </div>
      <p className="adm-ayuda">Dinero que entra o sale y no es una venta ni un gasto del negocio. Cuenta para tu saldo, no para la ganancia del negocio.</p>

      {!datos ? (
        <p className="adm-vacio">Cargando…</p>
      ) : datos.length === 0 ? (
        <p className="adm-vacio">No hay ingresos ni retiros en este periodo.</p>
      ) : (
        <>
          <p className="adm-meta adm-total-lista">
            Ingresos <b className="entra">{q(entra)}</b> · Retiros <b className="sale">{q(sale)}</b>
          </p>
          <div className="adm-tabla-envoltura">
            <table className="adm-tabla adm-tabla-gastos">
              <thead>
                <tr><th>Fecha</th><th>Descripción</th><th>Tipo</th><th>Monto</th><th /></tr>
              </thead>
              <tbody>
                {datos.map((m) => (
                  <tr key={m.id}>
                    <td>{m.fecha}</td>
                    <td>{m.descripcion}{m.notas && <span className="adm-meta"> · {m.notas}</span>}</td>
                    <td className="adm-celda-cat">{m.tipo === 'ingreso' ? 'Ingreso' : 'Retiro'}</td>
                    <td><b className={m.tipo === 'ingreso' ? 'entra' : 'sale'}>{m.tipo === 'ingreso' ? '+' : '−'}{q(m.monto)}</b></td>
                    <td>
                      <span className="adm-botones fin">
                        <button className="adm-btn" onClick={() => setEditando(m)}>Editar</button>
                        <button className="adm-btn peligro" onClick={() => borrar(m)} aria-label="Eliminar">✕</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editando && (
        <FormMovimiento
          tipo={typeof editando === 'string' ? editando : editando.tipo}
          movimiento={typeof editando === 'string' ? null : editando}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null)
            avisar('Movimiento guardado')
            recargar()
          }}
          manejarError={manejarError}
        />
      )}
    </div>
  )
}

// ---------- Resumen ----------
function Resumen({ desde, hasta, version, manejarError }) {
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    setR(null)
    api(`/finanzas/resumen?desde=${desde}&hasta=${hasta}`)
      .then((d) => vivo && setR(d))
      .catch((err) => vivo && !manejarError(err) && setError(err.message))
    return () => {
      vivo = false
    }
  }, [desde, hasta, version, manejarError])

  if (error) return <p className="adm-vacio">{error}</p>
  if (!r) return <p className="adm-vacio">Cargando…</p>

  const maxMes = Math.max(1, ...r.por_mes.flatMap((m) => [m.ingresos, m.gastos]))
  const maxCat = Math.max(1, ...r.por_categoria.map((c) => c.total))
  const margen = r.ingresos ? Math.round((r.ganancia / r.ingresos) * 100) : null

  return (
    <div className="adm-resumen">
      <div className="adm-stats adm-stats-dinero">
        <div className="adm-stat"><b>{q(r.ingresos)}</b><span>Ingresos</span></div>
        <div className="adm-stat"><b>{q(r.gastos)}</b><span>Gastos ({r.num_gastos})</span></div>
        <div className={r.ganancia >= 0 ? 'adm-stat positivo' : 'adm-stat negativo'}>
          <b>{q(r.ganancia)}</b>
          <span>{r.ganancia >= 0 ? 'Ganancia' : 'Pérdida'}{margen !== null && r.ganancia >= 0 ? ` · ${margen}% de lo vendido` : ''}</span>
        </div>
        <div className="adm-stat"><b>{r.ventas}</b><span>Ventas · {r.piezas} piezas</span></div>
        <div className="adm-stat"><b>{q(r.ticket_promedio)}</b><span>Promedio por venta</span></div>
        <div className="adm-stat"><b>{q(r.especiales.descuento)}</b><span>Descuento a amigos y familia ({r.especiales.ventas} ventas)</span></div>
      </div>
      <p className="adm-ayuda">
        Ganancia = lo que cobraste menos lo que gastaste en el periodo. Si compras filamento un mes y lo usas en varios, ese mes se verá más bajo; mira la tendencia en la gráfica.
      </p>

      <h3 className="adm-subtitulo">Últimos 12 meses</h3>
      <div className="adm-meses" role="img" aria-label="Ingresos y gastos por mes">
        {r.por_mes.map((m) => {
          const [anio, mes] = m.mes.split('-')
          return (
            <div key={m.mes} className="adm-mes" title={`${MESES[Number(mes) - 1]} ${anio}: ingresos ${q(m.ingresos)}, gastos ${q(m.gastos)}`}>
              <div className="adm-mes-barras">
                <span className="ingreso" style={{ height: `${(m.ingresos / maxMes) * 100}%` }} />
                <span className="gasto" style={{ height: `${(m.gastos / maxMes) * 100}%` }} />
              </div>
              <span className="adm-mes-nombre">{MESES[Number(mes) - 1]}</span>
            </div>
          )
        })}
      </div>
      <p className="adm-leyenda"><span className="ingreso" /> Ingresos <span className="gasto" /> Gastos</p>

      <div className="adm-dos-columnas">
        <div>
          <h3 className="adm-subtitulo">Más vendidos</h3>
          {r.mas_vendidos.length === 0 ? (
            <p className="adm-vacio">Sin ventas en este periodo.</p>
          ) : (
            <div className="adm-tabla-envoltura">
            <table className="adm-tabla">
              <thead>
                <tr><th>Producto</th><th>Piezas</th><th>Vendido</th></tr>
              </thead>
              <tbody>
                {r.mas_vendidos.map((p, i) => (
                  <tr key={(p.producto_id ?? 'p') + p.nombre}>
                    <td>
                      <span className="adm-tabla-prod">
                        <span className="adm-puesto">{i + 1}</span>
                        {p.foto && <img src={p.foto} alt="" />}
                        {p.nombre}
                      </span>
                    </td>
                    <td>{p.cantidad}</td>
                    <td>{q(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>

        <div>
          <h3 className="adm-subtitulo">Gastos por categoría</h3>
          {r.por_categoria.length === 0 ? (
            <p className="adm-vacio">Sin gastos en este periodo.</p>
          ) : (
            <div className="adm-barras-h">
              {r.por_categoria.map((c) => (
                <div key={c.categoria} className="adm-barra-h">
                  <div className="adm-barra-h-texto">
                    <span>{c.categoria}</span>
                    <b>{q(c.total)}</b>
                  </div>
                  <div className="adm-barra-h-fondo"><span style={{ width: `${(c.total / maxCat) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}

          {r.por_metodo.length > 0 && (
            <>
              <h3 className="adm-subtitulo">Cómo te pagaron</h3>
              <table className="adm-tabla">
                <tbody>
                  {r.por_metodo.map((m) => (
                    <tr key={m.metodo_pago}><td>{nombreMetodo[m.metodo_pago] ?? m.metodo_pago}</td><td>{q(m.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------- Ventas ----------
function Ventas({ desde, hasta, version, recargar, avisar, manejarError, productos, motivos, alGuardarAjuste }) {
  const [datos, setDatos] = useState(null)
  const [editando, setEditando] = useState(null)
  const [editarMotivos, setEditarMotivos] = useState(false)

  useEffect(() => {
    let vivo = true
    setDatos(null)
    api(`/ventas?desde=${desde}&hasta=${hasta}`)
      .then((d) => vivo && setDatos(d.ventas))
      .catch((err) => vivo && !manejarError(err) && avisar(err.message, true))
    return () => {
      vivo = false
    }
  }, [desde, hasta, version, avisar, manejarError])

  const total = (datos ?? []).reduce((s, v) => s + v.total, 0)

  async function borrar(v) {
    if (!window.confirm(`¿Eliminar la venta #${v.id} de ${q(v.total)}? No se puede deshacer.`)) return
    try {
      await api(`/ventas/${v.id}`, { metodo: 'DELETE' })
      avisar('Venta eliminada')
      recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  function exportar() {
    const filas = [['Venta', 'Fecha', 'Cliente', 'Forma de pago', 'Precio especial', 'Producto', 'Cantidad', 'Precio normal c/u', 'Cobrado c/u', 'Subtotal']]
    datos.forEach((v) =>
      v.items.forEach((it) =>
        filas.push([
          v.id, v.fecha, v.cliente ?? '', nombreMetodo[v.metodo_pago], v.tipo_precio === 'especial' ? v.motivo_precio || 'Sí' : '',
          it.descripcion, it.cantidad, it.precio_lista ?? it.precio_unitario, it.precio_unitario, (it.cantidad * it.precio_unitario).toFixed(2),
        ])
      )
    )
    descargarCsv(`ventas_${desde}_a_${hasta}.csv`, filas)
  }

  return (
    <div>
      <div className="adm-barra">
        <button className="adm-btn primario" onClick={() => setEditando('nueva')}>+ Registrar venta</button>
        <div className="adm-botones">
          <button className="adm-btn" onClick={() => setEditarMotivos(true)}>Motivos de precio especial</button>
          {datos?.length > 0 && <button className="adm-btn" onClick={exportar}>Exportar CSV</button>}
        </div>
      </div>

      {!datos ? (
        <p className="adm-vacio">Cargando…</p>
      ) : datos.length === 0 ? (
        <p className="adm-vacio">No hay ventas en este periodo.</p>
      ) : (
        <>
          <p className="adm-meta adm-total-lista">{datos.length} venta(s) · Total <b>{q(total)}</b></p>
          <div className="adm-lista">
            {datos.map((v) => (
              <article key={v.id} className="adm-item adm-venta">
                <div className="adm-datos">
                  <h3>
                    {q(v.total)}
                    {v.tipo_precio === 'especial' && <span className="adm-badge especial">{v.motivo_precio || 'Precio especial'}</span>}
                    {v.pedido_id && <span className="adm-badge pedido">Pedido #{v.pedido_id}</span>}
                    {v.automatica && <span className="adm-badge" title="Se registró al marcar el pedido como entregado">Automática</span>}
                  </h3>
                  <p className="adm-venta-items">
                    {v.items.map((it) => `${it.cantidad} × ${it.descripcion}`).join(' · ')}
                  </p>
                  <p className="adm-meta">
                    #{v.id} · {v.fecha}{v.cliente ? ` · ${v.cliente}` : ''} · {nombreMetodo[v.metodo_pago]}
                    {v.descuento > 0 ? ` · descuento ${q(v.descuento)}` : ''}
                  </p>
                </div>
                <div className="adm-botones">
                  <button className="adm-btn" onClick={() => setEditando(v)}>Editar</button>
                  <button className="adm-btn peligro" onClick={() => borrar(v)}>Eliminar</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {editando && (
        <FormVenta
          venta={editando === 'nueva' ? null : editando}
          productos={productos}
          motivos={motivos}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null)
            avisar('Venta guardada')
            recargar()
          }}
          manejarError={manejarError}
        />
      )}
      {editarMotivos && (
        <EditorLista
          titulo="Motivos de precio especial"
          ayuda="Aparecen al marcar 'Precio especial' en una venta."
          clave="motivos_precio"
          inicial={motivos}
          alCerrar={() => setEditarMotivos(false)}
          alGuardarAjuste={alGuardarAjuste}
          avisar={avisar}
          manejarError={manejarError}
        />
      )}
    </div>
  )
}

// ---------- Gastos ----------
function Gastos({ desde, hasta, version, recargar, avisar, manejarError, categorias, alGuardarAjuste }) {
  const [datos, setDatos] = useState(null)
  const [filtro, setFiltro] = useState('')
  const [editando, setEditando] = useState(null)
  const [editarCategorias, setEditarCategorias] = useState(false)

  useEffect(() => {
    let vivo = true
    setDatos(null)
    api(`/gastos?desde=${desde}&hasta=${hasta}`)
      .then((d) => vivo && setDatos(d.gastos))
      .catch((err) => vivo && !manejarError(err) && avisar(err.message, true))
    return () => {
      vivo = false
    }
  }, [desde, hasta, version, avisar, manejarError])

  const visibles = useMemo(() => (datos ?? []).filter((g) => !filtro || g.categoria === filtro), [datos, filtro])
  const total = visibles.reduce((s, g) => s + g.monto, 0)
  const enUso = useMemo(() => [...new Set([...categorias, ...(datos ?? []).map((g) => g.categoria)])], [categorias, datos])

  async function borrar(g) {
    if (!window.confirm(`¿Eliminar "${g.descripcion}" (${q(g.monto)})?`)) return
    try {
      await api(`/gastos/${g.id}`, { metodo: 'DELETE' })
      avisar('Gasto eliminado')
      recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  function exportar() {
    const filas = [['Fecha', 'Categoría', 'Descripción', 'Proveedor', 'Monto', 'Notas']]
    visibles.forEach((g) => filas.push([g.fecha, g.categoria, g.descripcion, g.proveedor ?? '', g.monto.toFixed(2), g.notas ?? '']))
    descargarCsv(`gastos_${desde}_a_${hasta}.csv`, filas)
  }

  return (
    <div>
      <div className="adm-barra">
        <button className="adm-btn primario" onClick={() => setEditando('nuevo')}>+ Registrar gasto</button>
        <div className="adm-botones">
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Categoría" className="adm-select-auto">
            <option value="">Todas las categorías</option>
            {enUso.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button className="adm-btn" onClick={() => setEditarCategorias(true)}>Categorías</button>
          {visibles.length > 0 && <button className="adm-btn" onClick={exportar}>Exportar CSV</button>}
        </div>
      </div>

      {!datos ? (
        <p className="adm-vacio">Cargando…</p>
      ) : visibles.length === 0 ? (
        <p className="adm-vacio">No hay gastos en este periodo.</p>
      ) : (
        <>
          <p className="adm-meta adm-total-lista">{visibles.length} gasto(s) · Total <b>{q(total)}</b></p>
          <div className="adm-tabla-envoltura">
            <table className="adm-tabla adm-tabla-gastos">
              <thead>
                <tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th>Monto</th><th /></tr>
              </thead>
              <tbody>
                {visibles.map((g) => (
                  <tr key={g.id}>
                    <td>{g.fecha}</td>
                    <td>
                      {g.descripcion}
                      {g.proveedor && <span className="adm-meta"> · {g.proveedor}</span>}
                    </td>
                    <td className="adm-celda-cat">{g.categoria}</td>
                    <td><b>{q(g.monto)}</b></td>
                    <td>
                      <span className="adm-botones fin">
                        <button className="adm-btn" onClick={() => setEditando(g)}>Editar</button>
                        <button className="adm-btn peligro" onClick={() => borrar(g)} aria-label="Eliminar">✕</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editando && (
        <FormGasto
          gasto={editando === 'nuevo' ? null : editando}
          categorias={categorias}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null)
            avisar('Gasto guardado')
            recargar()
          }}
          manejarError={manejarError}
        />
      )}
      {editarCategorias && (
        <EditorLista
          titulo="Categorías de gasto"
          ayuda="Cambiar el nombre de una categoría no cambia los gastos ya registrados con el nombre anterior."
          clave="categorias_gasto"
          inicial={categorias}
          alCerrar={() => setEditarCategorias(false)}
          alGuardarAjuste={alGuardarAjuste}
          avisar={avisar}
          manejarError={manejarError}
        />
      )}
    </div>
  )
}

function FormGasto({ gasto, categorias, alCerrar, alGuardar, manejarError }) {
  const [f, setF] = useState(
    gasto ?? { fecha: hoyInput(), categoria: categorias[0] ?? '', descripcion: '', monto: '', proveedor: '', notas: '' }
  )
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const poner = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }))
  const opciones = categorias.includes(f.categoria) || !f.categoria ? categorias : [f.categoria, ...categorias]

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      if (gasto) await api(`/gastos/${gasto.id}`, { metodo: 'PUT', cuerpo: f })
      else await api('/gastos', { metodo: 'POST', cuerpo: f })
      alGuardar()
    } catch (err) {
      if (!manejarError(err)) setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal" onSubmit={guardar}>
        <h2>{gasto ? 'Editar gasto' : 'Registrar gasto'}</h2>
        <label>
          ¿Qué compraste o pagaste?
          <input value={f.descripcion} onChange={poner('descripcion')} required maxLength={200} placeholder="Ej. Hotend nuevo, 2 pliegos de celofán, cajas de cartón" autoFocus />
        </label>
        <div className="adm-fila">
          <label>
            Monto (Q)
            <input type="number" min="0" step="0.01" value={f.monto} onChange={poner('monto')} required />
          </label>
          <label>
            Fecha
            <input type="date" value={f.fecha} onChange={poner('fecha')} required />
          </label>
        </div>
        <label>
          Categoría
          <select value={f.categoria} onChange={poner('categoria')} required>
            {opciones.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Proveedor o tienda (opcional)
          <input value={f.proveedor ?? ''} onChange={poner('proveedor')} maxLength={80} />
        </label>
        <label>
          Notas (opcional)
          <textarea rows={2} value={f.notas ?? ''} onChange={poner('notas')} maxLength={1000} />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar gasto'}</button>
        </div>
      </form>
    </div>
  )
}

// Editor simple de una lista de textos (categorías de gasto, motivos de precio especial)
function EditorLista({ titulo, ayuda, clave, inicial, alCerrar, alGuardarAjuste, avisar, manejarError }) {
  const [lista, setLista] = useState(inicial)
  const [nuevo, setNuevo] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    setGuardando(true)
    try {
      const v = await api(`/ajustes/${clave}`, { metodo: 'PUT', cuerpo: lista })
      alGuardarAjuste(clave, v)
      avisar('Guardado')
      alCerrar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="adm-modal">
        <h2>{titulo}</h2>
        <p className="adm-ayuda">{ayuda}</p>
        <div className="adm-paleta">
          {lista.map((t, i) => (
            <div key={i} className="adm-color">
              <input value={t} onChange={(e) => setLista(lista.map((x, n) => (n === i ? e.target.value : x)))} maxLength={80} />
              <button className="adm-btn peligro" onClick={() => setLista(lista.filter((_, n) => n !== i))} aria-label={`Quitar ${t}`}>✕</button>
            </div>
          ))}
        </div>
        <form
          className="adm-color nuevo"
          onSubmit={(e) => {
            e.preventDefault()
            if (nuevo.trim()) setLista([...lista, nuevo.trim()])
            setNuevo('')
          }}
        >
          <input value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Agregar…" maxLength={80} />
          <button className="adm-btn">+ Agregar</button>
        </form>
        <div className="adm-acciones">
          <button className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </div>
    </div>
  )
}
