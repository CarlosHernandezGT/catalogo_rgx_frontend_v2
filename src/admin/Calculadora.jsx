import { useMemo, useState } from 'react'
import { api } from './api.js'

// Tu modelo de costos de RGX 3D LAB. Los parámetros se guardan en la base de datos
// (pestaña "Parámetros") y se pueden cambiar cuando suba el filamento o la luz.
const POR_DEFECTO = {
  precio_rollo: 170, gramos_rollo: 1000, viaje: 50, rollos_por_viaje: 2,
  desperdicio_pct: 10, kw: 0.25, precio_kwh: 5, desgaste_hora: 1.5,
  valor_hora: 10, horas_una_placa: 0.2, horas_por_placa_extra: 0.1,
  margenes: [
    { hasta: 100, pct: 100 },
    { hasta: 300, pct: 50 },
    { hasta: 800, pct: 50 },
    { hasta: null, pct: 40 },
  ],
  piso_pct: 50, descuento_conocidos_pct: 25, redondeo: 5,
}

const q = (n) => `Q${(Number.isFinite(n) ? n : 0).toFixed(2)}`
const redondearArriba = (n, paso) => (paso > 0 ? Math.ceil(n / paso - 1e-9) * paso : Math.ceil(n * 100) / 100)

export function calcular(par, t) {
  const kg = par.gramos_rollo / 1000
  const precioKg = par.precio_rollo / kg + par.viaje / par.rollos_por_viaje / kg
  const filamento = (t.gramos / 1000) * precioKg * (1 + par.desperdicio_pct / 100)
  const electricidad = t.horas * par.kw * par.precio_kwh
  const desgaste = t.horas * par.desgaste_hora
  const horasTuyas = t.placas <= 1 ? par.horas_una_placa : t.placas * par.horas_por_placa_extra
  const tiempo = horasTuyas * par.valor_hora
  const accesorios = t.accesorios * t.piezas
  const costo = filamento + electricidad + desgaste + tiempo + accesorios

  const margen = (par.margenes.find((m) => m.hasta === null || costo < m.hasta) ?? par.margenes.at(-1)).pct
  const piezas = Math.max(1, t.piezas)
  const costoPieza = costo / piezas
  const piso = redondearArriba((costo * (1 + par.piso_pct / 100)) / piezas, par.redondeo)
  const venta = Math.max(redondearArriba((costo * (1 + margen / 100)) / piezas, par.redondeo), piso)
  const conocidos = Math.max(redondearArriba(venta * (1 - par.descuento_conocidos_pct / 100), par.redondeo), piso)

  return { precioKg, filamento, electricidad, desgaste, horasTuyas, tiempo, accesorios, costo, costoPieza, margen, piso, venta, conocidos, piezas }
}

export default function Calculadora({ parametros, alGuardar, avisar, manejarError }) {
  const [vista, setVista] = useState('calcular')
  const [par, setPar] = useState({ ...POR_DEFECTO, ...(parametros ?? {}) })
  const [t, setT] = useState({ gramos: '', horas: '', minutos: '', placas: 1, piezas: 1, accesorios: 0 })
  const [guardando, setGuardando] = useState(false)

  const trabajo = {
    gramos: Number(t.gramos) || 0,
    horas: (Number(t.horas) || 0) + (Number(t.minutos) || 0) / 60,
    placas: Math.max(1, Number(t.placas) || 1),
    piezas: Math.max(1, Number(t.piezas) || 1),
    accesorios: Number(t.accesorios) || 0,
  }
  const r = useMemo(() => calcular(par, trabajo), [par, trabajo.gramos, trabajo.horas, trabajo.placas, trabajo.piezas, trabajo.accesorios]) // eslint-disable-line react-hooks/exhaustive-deps
  const hayDatos = trabajo.gramos > 0 || trabajo.horas > 0

  const ponerT = (k) => (e) => setT({ ...t, [k]: e.target.value })
  const ponerP = (k) => (e) => setPar({ ...par, [k]: e.target.value === '' ? '' : Number(e.target.value) })

  async function guardar() {
    setGuardando(true)
    try {
      const v = await api('/ajustes/calculadora', { metodo: 'PUT', cuerpo: par })
      setPar(v)
      alGuardar(v)
      avisar('Parámetros guardados')
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section>
      <div className="adm-chips">
        <button className={vista === 'calcular' ? 'adm-chip activa' : 'adm-chip'} onClick={() => setVista('calcular')}>Calcular precio</button>
        <button className={vista === 'parametros' ? 'adm-chip activa' : 'adm-chip'} onClick={() => setVista('parametros')}>Parámetros</button>
      </div>

      {vista === 'calcular' ? (
        <div className="adm-calc">
          <div className="adm-calc-entrada">
            <p className="adm-ayuda">Copia los datos del laminador (Bambu Studio u Orca) de todo el trabajo.</p>
            <div className="adm-fila">
              <label className="adm-campo">
                Filamento total (g, con soportes)
                <input type="number" min="0" step="0.1" value={t.gramos} onChange={ponerT('gramos')} placeholder="750" />
              </label>
              <label className="adm-campo">
                Placas
                <input type="number" min="1" step="1" value={t.placas} onChange={ponerT('placas')} />
              </label>
            </div>
            <div className="adm-fila">
              <label className="adm-campo">
                Tiempo de impresión: horas
                <input type="number" min="0" step="1" value={t.horas} onChange={ponerT('horas')} placeholder="23" />
              </label>
              <label className="adm-campo">
                minutos
                <input type="number" min="0" max="59" step="1" value={t.minutos} onChange={ponerT('minutos')} placeholder="5" />
              </label>
            </div>
            <div className="adm-fila">
              <label className="adm-campo">
                Piezas que salen
                <input type="number" min="1" step="1" value={t.piezas} onChange={ponerT('piezas')} />
              </label>
              <label className="adm-campo">
                Accesorios por pieza (Q)
                <input type="number" min="0" step="0.01" value={t.accesorios} onChange={ponerT('accesorios')} placeholder="argolla, imán…" />
              </label>
            </div>
          </div>

          <div className="adm-calc-resultado">
            {!hayDatos ? (
              <p className="adm-vacio">Escribe los gramos y el tiempo para ver el precio.</p>
            ) : (
              <>
                <div className="adm-precios">
                  <div className="destacado">
                    <span>Precio de venta{r.piezas > 1 ? ' c/u' : ''}</span>
                    <b>{q(r.venta)}</b>
                  </div>
                  <div>
                    <span>Precio para conocidos</span>
                    <b>{q(r.conocidos)}</b>
                  </div>
                  <div>
                    <span>Mínimo (piso +{par.piso_pct}%)</span>
                    <b>{q(r.piso)}</b>
                  </div>
                </div>
                <table className="adm-tabla adm-desglose">
                  <tbody>
                    <tr><td>Filamento ({trabajo.gramos} g a {q(r.precioKg)}/kg + {par.desperdicio_pct}% desperdicio)</td><td>{q(r.filamento)}</td></tr>
                    <tr><td>Electricidad ({trabajo.horas.toFixed(2)} h × {par.kw} kW × Q{par.precio_kwh}/kWh)</td><td>{q(r.electricidad)}</td></tr>
                    <tr><td>Desgaste de la impresora (Q{par.desgaste_hora}/h)</td><td>{q(r.desgaste)}</td></tr>
                    <tr><td>Tu tiempo ({r.horasTuyas.toFixed(2)} h × Q{par.valor_hora}/h)</td><td>{q(r.tiempo)}</td></tr>
                    {r.accesorios > 0 && <tr><td>Accesorios</td><td>{q(r.accesorios)}</td></tr>}
                    <tr className="total"><td>Costo real del trabajo</td><td>{q(r.costo)}</td></tr>
                    {r.piezas > 1 && <tr><td>Costo por pieza ({r.piezas} piezas)</td><td>{q(r.costoPieza)}</td></tr>}
                    <tr><td>Margen aplicado (por costo del trabajo)</td><td>+{r.margen}%</td></tr>
                    <tr><td>Ganancia por {r.piezas > 1 ? 'pieza' : 'trabajo'} al precio de venta</td><td>{q(r.venta - r.costoPieza)}</td></tr>
                  </tbody>
                </table>
                <p className="adm-ayuda">Los precios se redondean hacia arriba a múltiplos de Q{par.redondeo}.</p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="adm-parametros">
          <p className="adm-ayuda">Cambia estos valores cuando suban tus costos. Se guardan para la próxima vez.</p>
          <fieldset>
            <legend>Filamento</legend>
            <div className="adm-fila cuatro">
              <label>Precio del rollo (Q)<input type="number" step="0.01" value={par.precio_rollo} onChange={ponerP('precio_rollo')} /></label>
              <label>Gramos por rollo<input type="number" value={par.gramos_rollo} onChange={ponerP('gramos_rollo')} /></label>
              <label>Viaje a comprar (Q)<input type="number" step="0.01" value={par.viaje} onChange={ponerP('viaje')} /></label>
              <label>Rollos por viaje<input type="number" value={par.rollos_por_viaje} onChange={ponerP('rollos_por_viaje')} /></label>
            </div>
            <label className="adm-corto">Desperdicio y fallos (%)<input type="number" value={par.desperdicio_pct} onChange={ponerP('desperdicio_pct')} /></label>
          </fieldset>
          <fieldset>
            <legend>Máquina</legend>
            <div className="adm-fila tres">
              <label>Consumo (kW)<input type="number" step="0.01" value={par.kw} onChange={ponerP('kw')} /></label>
              <label>Precio kWh (Q)<input type="number" step="0.01" value={par.precio_kwh} onChange={ponerP('precio_kwh')} /></label>
              <label>Desgaste por hora (Q)<input type="number" step="0.01" value={par.desgaste_hora} onChange={ponerP('desgaste_hora')} /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Tu tiempo</legend>
            <div className="adm-fila tres">
              <label>Valor de tu hora (Q)<input type="number" step="0.01" value={par.valor_hora} onChange={ponerP('valor_hora')} /></label>
              <label>Horas si es 1 placa<input type="number" step="0.05" value={par.horas_una_placa} onChange={ponerP('horas_una_placa')} /></label>
              <label>Horas por placa (varias)<input type="number" step="0.05" value={par.horas_por_placa_extra} onChange={ponerP('horas_por_placa_extra')} /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Márgenes según el costo del trabajo</legend>
            {par.margenes.map((m, i) => (
              <div key={i} className="adm-fila adm-margen">
                <label>
                  {i === par.margenes.length - 1 ? 'Más de lo anterior' : `Costo menor a (Q)`}
                  {i < par.margenes.length - 1 && (
                    <input
                      type="number"
                      value={m.hasta ?? ''}
                      onChange={(e) => setPar({ ...par, margenes: par.margenes.map((x, n) => (n === i ? { ...x, hasta: Number(e.target.value) } : x)) })}
                    />
                  )}
                </label>
                <label>
                  Margen (%)
                  <input
                    type="number"
                    value={m.pct}
                    onChange={(e) => setPar({ ...par, margenes: par.margenes.map((x, n) => (n === i ? { ...x, pct: Number(e.target.value) } : x)) })}
                  />
                </label>
              </div>
            ))}
            <div className="adm-fila tres">
              <label>Piso mínimo (+%)<input type="number" value={par.piso_pct} onChange={ponerP('piso_pct')} /></label>
              <label>Descuento a conocidos (%)<input type="number" value={par.descuento_conocidos_pct} onChange={ponerP('descuento_conocidos_pct')} /></label>
              <label>Redondear a (Q)<input type="number" value={par.redondeo} onChange={ponerP('redondeo')} /></label>
            </div>
          </fieldset>
          <div className="adm-acciones">
            <button className="adm-btn" onClick={() => setPar({ ...POR_DEFECTO, ...(parametros ?? {}) })}>Deshacer cambios</button>
            <button className="adm-btn primario" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar parámetros'}</button>
          </div>
        </div>
      )}
    </section>
  )
}
