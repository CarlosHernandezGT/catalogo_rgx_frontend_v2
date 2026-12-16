import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import GestorFotos from './GestorFotos.jsx'
import CasillasMedidas from '../components/CasillasMedidas.jsx'
import { componerMedidas, parsearMedidas } from '../lib/medidas.js'
import { fechaLegible } from './fechas.js'
import FormVenta from './FormVenta.jsx'

export const ESTADOS = [
  ['nuevo', 'Nuevo'],
  ['cotizado', 'Cotizado'],
  ['imprimiendo', 'Imprimiendo'],
  ['listo', 'Listo'],
  ['entregado', 'Entregado'],
  ['cancelado', 'Cancelado'],
]
const nombreEstado = Object.fromEntries(ESTADOS)

// Número de WhatsApp de Guatemala: si escribieron 8 dígitos, se antepone 502
function enlaceWa(contacto) {
  const d = String(contacto ?? '').replace(/\D/g, '')
  if (d.length < 8) return null
  return `https://wa.me/${d.length === 8 ? `502${d}` : d}`
}

const VACIO = { cliente: '', contacto: '', descripcion: '', medidas: parsearMedidas(''), cantidad: '', total: '', estado: 'cotizado', notas: '', fotos: [], enlace_modelo: '' }

// Nombre corto del sitio del modelo (makerworld.com -> MakerWorld)
function sitioDe(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '')
    return { 'makerworld.com': 'MakerWorld', 'printables.com': 'Printables', 'thingiverse.com': 'Thingiverse', 'cults3d.com': 'Cults' }[h] ?? h
  } catch {
    return 'enlace'
  }
}

export default function Pedidos({ avisar, manejarError, alCambiarNuevos, productos = [], motivos = [] }) {
  const [pedidos, setPedidos] = useState(null)
  const [filtro, setFiltro] = useState('activos')
  const [editando, setEditando] = useState(null) // null | 'nuevo' | pedido
  const [ventaDe, setVentaDe] = useState(null) // pedido del que se registra la venta
  const [ventaDirecta, setVentaDirecta] = useState(false) // venta sin pedido (en persona, en el bazar, etc.)

  const cargar = useCallback(async () => {
    try {
      const lista = await api('/pedidos')
      setPedidos(lista)
      alCambiarNuevos?.(lista.filter((p) => p.estado === 'nuevo').length)
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }, [avisar, manejarError, alCambiarNuevos])

  useEffect(() => {
    cargar()
  }, [cargar])

  const conteo = useMemo(() => {
    const c = Object.fromEntries(ESTADOS.map(([k]) => [k, 0]))
    pedidos?.forEach((p) => c[p.estado]++)
    return c
  }, [pedidos])

  const visibles = (pedidos ?? []).filter((p) =>
    filtro === 'activos' ? !['entregado', 'cancelado'].includes(p.estado) : filtro === 'todos' || p.estado === filtro
  )

  const porCobrar = (pedidos ?? [])
    .filter((p) => ['cotizado', 'imprimiendo', 'listo'].includes(p.estado))
    .reduce((s, p) => s + (p.total ?? 0), 0)

  // Avisa qué pasó con la venta automática del pedido
  const avisarVenta = useCallback(
    (r) => {
      if (r?.venta === 'creada') avisar(`Entregado · venta #${r.venta_id} registrada por Q${r.total.toFixed(2)} (efectivo; puedes editarla en Finanzas)`)
      else if (r?.venta === 'quitada') avisar('Se quitó la venta automática de este pedido')
      else if (r?.venta === 'sin_total') avisar('Entregado. No tiene total, así que registra la venta con "Registrar venta"', true)
    },
    [avisar]
  )

  async function cambiarEstado(p, estado) {
    // Entregado sin total y sin venta: abre el formulario de venta para poner el precio
    if (estado === 'entregado' && !p.venta_id && p.total == null) {
      setVentaDe({ ...p, entregarAlGuardar: true })
      return
    }
    if (p.estado === 'entregado' && estado !== 'entregado' && p.venta_automatica &&
        !window.confirm(`El pedido tiene la venta automática #${p.venta_id}. Si lo sacas de "Entregado" esa venta se quita. ¿Continuar?`)) {
      return
    }
    try {
      avisarVenta(await api(`/pedidos/${p.id}`, { metodo: 'PATCH', cuerpo: { estado } }))
      await cargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  async function borrar(p) {
    if (!window.confirm(`¿Eliminar el pedido de ${p.cliente}? No se puede deshacer.`)) return
    try {
      await api(`/pedidos/${p.id}`, { metodo: 'DELETE' })
      avisar('Pedido eliminado')
      await cargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  if (!pedidos) return <p className="adm-vacio">Cargando pedidos…</p>

  return (
    <section>
      <div className="adm-barra">
        <button className="adm-btn primario" onClick={() => setEditando('nuevo')}>+ Anotar pedido</button>
        <button className="adm-btn" onClick={() => setVentaDirecta(true)}>+ Venta directa</button>
        <p className="adm-meta">
          Por cobrar (cotizados, imprimiendo y listos): <b>Q{porCobrar.toFixed(2)}</b>
        </p>
      </div>
      <p className="adm-ayuda">Los pedidos del formulario "Pedido personalizado" del catálogo llegan aquí como <b>Nuevo</b>.</p>

      <div className="adm-chips">
        {[['activos', 'En curso'], ...ESTADOS, ['todos', 'Todos']].map(([k, n]) => (
          <button key={k} className={filtro === k ? 'adm-chip activa' : 'adm-chip'} onClick={() => setFiltro(k)}>
            {n}
            {conteo[k] > 0 && <span>{conteo[k]}</span>}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <p className="adm-vacio">No hay pedidos aquí.</p>
      ) : (
        <div className="adm-lista">
          {visibles.map((p) => {
            const wa = enlaceWa(p.contacto)
            return (
              <article key={p.id} className={`adm-item adm-pedido estado-${p.estado}`}>
                {p.fotos?.[0] && <img src={p.fotos[0]} alt="" />}
                <div className="adm-datos">
                  <h3>
                    {p.cliente}
                    {p.origen === 'web' && <span className="adm-badge web">Web</span>}
                  </h3>
                  {p.descripcion && <p className="adm-pedido-desc">{p.descripcion}</p>}
                  {p.enlace_modelo && (
                    <p className="adm-pedido-enlace">
                      <a href={p.enlace_modelo} target="_blank" rel="noreferrer">Ver modelo en {sitioDe(p.enlace_modelo)} ↗</a>
                      <span>Revisa la licencia antes de cotizar</span>
                    </p>
                  )}
                  <p className="adm-meta">
                    #{p.id} · {fechaLegible(p.creado_en)}
                    {p.cantidad ? ` · ${p.cantidad} pza` : ''}
                    {p.medidas ? ` · ${p.medidas}` : ''}
                    {p.total != null ? ` · Q${p.total.toFixed(2)}` : ''}
                    {p.fotos?.length > 1 ? ` · ${p.fotos.length} fotos` : ''}
                  </p>
                </div>
                <div className="adm-botones">
                  <select value={p.estado} onChange={(e) => cambiarEstado(p, e.target.value)} aria-label="Estado" className={`adm-estado estado-${p.estado}`}>
                    {ESTADOS.map(([k, n]) => (
                      <option key={k} value={k}>{n}</option>
                    ))}
                  </select>
                  {wa && (
                    <a className="adm-btn" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
                  )}
                  {p.venta_id ? (
                    <span
                      className="adm-badge vendido"
                      title={p.venta_automatica ? 'Se registró sola al marcarlo como entregado' : 'Ya registraste la venta de este pedido'}
                    >
                      Venta #{p.venta_id}{p.venta_automatica ? ' · auto' : ''}
                    </span>
                  ) : (
                    p.estado !== 'cancelado' && (
                      <button className="adm-btn" onClick={() => setVentaDe(p)}>Registrar venta</button>
                    )
                  )}
                  <button className="adm-btn" onClick={() => setEditando(p)}>Abrir</button>
                  <button className="adm-btn peligro" onClick={() => borrar(p)}>Eliminar</button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {ventaDe && (
        <FormVenta
          inicial={{
            pedido_id: ventaDe.id,
            cliente: ventaDe.cliente,
            items: [
              {
                producto_id: null,
                descripcion: (ventaDe.descripcion || `Pedido #${ventaDe.id}`).slice(0, 200),
                cantidad: 1,
                precio_unitario: ventaDe.total ?? '',
              },
            ],
          }}
          productos={productos}
          motivos={motivos}
          alCerrar={() => setVentaDe(null)}
          entregar={Boolean(ventaDe.entregarAlGuardar)}
          alGuardar={async (_venta, { marcarEntregado }) => {
            const pedido = ventaDe
            setVentaDe(null)
            if (marcarEntregado && pedido.estado !== 'entregado') {
              await api(`/pedidos/${pedido.id}`, { metodo: 'PATCH', cuerpo: { estado: 'entregado' } }).catch(() => {})
            }
            avisar('Venta registrada')
            await cargar()
          }}
          manejarError={manejarError}
        />
      )}

      {ventaDirecta && (
        <FormVenta
          productos={productos}
          motivos={motivos}
          alCerrar={() => setVentaDirecta(false)}
          alGuardar={() => {
            setVentaDirecta(false)
            avisar('Venta registrada. La ves en Finanzas')
          }}
          manejarError={manejarError}
        />
      )}

      {editando && (
        <FormPedidoAdmin
          pedido={editando === 'nuevo' ? null : editando}
          alCerrar={() => setEditando(null)}
          alGuardar={async (r) => {
            setEditando(null)
            avisarVenta(r)
            await cargar()
          }}
          avisar={avisar}
          manejarError={manejarError}
        />
      )}
    </section>
  )
}

function FormPedidoAdmin({ pedido, alCerrar, alGuardar, avisar, manejarError }) {
  const [f, setF] = useState(() =>
    pedido
      ? {
          ...VACIO,
          ...pedido,
          medidas: parsearMedidas(pedido.medidas),
          cantidad: pedido.cantidad ?? '',
          total: pedido.total ?? '',
          contacto: pedido.contacto ?? '',
          descripcion: pedido.descripcion ?? '',
          notas: pedido.notas ?? '',
          enlace_modelo: pedido.enlace_modelo ?? '',
        }
      : VACIO
  )
  const [guardando, setGuardando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  const poner = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }))

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])

  async function guardar(e) {
    e.preventDefault()
    if (subiendo) return
    setGuardando(true)
    setError('')
    const cuerpo = {
      cliente: f.cliente,
      contacto: f.contacto,
      descripcion: f.descripcion,
      medidas: componerMedidas(f.medidas) || f.medidas.anterior || null,
      cantidad: f.cantidad,
      total: f.total,
      estado: f.estado,
      notas: f.notas,
      fotos: f.fotos,
      enlace_modelo: f.enlace_modelo,
    }
    try {
      const r = pedido
        ? await api(`/pedidos/${pedido.id}`, { metodo: 'PUT', cuerpo })
        : await api('/pedidos', { metodo: 'POST', cuerpo })
      avisar(pedido ? 'Pedido actualizado' : 'Pedido anotado')
      await alGuardar(r)
    } catch (err) {
      if (!manejarError(err)) setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal" onSubmit={guardar}>
        <h2>{pedido ? `Pedido #${pedido.id}` : 'Anotar pedido'}</h2>
        {pedido?.origen === 'web' && <p className="adm-ayuda">Llegó desde el formulario del catálogo el {fechaLegible(pedido.creado_en)}.</p>}

        <div className="adm-fila">
          <label>
            Cliente
            <input value={f.cliente} onChange={poner('cliente')} required maxLength={80} />
          </label>
          <label>
            WhatsApp / contacto
            <input value={f.contacto} onChange={poner('contacto')} maxLength={80} />
          </label>
        </div>

        <label>
          Descripción
          <textarea rows={4} value={f.descripcion} onChange={poner('descripcion')} maxLength={2000} />
        </label>

        <label>
          Enlace del modelo (opcional)
          <input value={f.enlace_modelo} onChange={poner('enlace_modelo')} placeholder="https://makerworld.com/es/models/…" maxLength={300} />
        </label>
        {f.enlace_modelo && /^https:\/\//.test(f.enlace_modelo) && (
          <p className="adm-pedido-enlace">
            <a href={f.enlace_modelo} target="_blank" rel="noreferrer">Abrir modelo ↗</a>
            <span>Revisa que su licencia permita vender impresiones antes de cotizar</span>
          </p>
        )}

        <div>
          <span className="adm-etiqueta">Medidas</span>
          <CasillasMedidas
            valor={f.medidas}
            cambiar={(m) => setF((prev) => ({ ...prev, medidas: { ...m, anterior: prev.medidas.anterior } }))}
            idBase="ped-medida"
          />
          {!componerMedidas(f.medidas) && f.medidas.anterior && <p className="adm-ayuda">Medida anotada: <b>{f.medidas.anterior}</b></p>}
        </div>

        <div className="adm-fila tres">
          <label>
            Cantidad
            <input type="number" min="1" value={f.cantidad} onChange={poner('cantidad')} />
          </label>
          <label>
            Total (Q)
            <input type="number" min="0" step="0.01" value={f.total} onChange={poner('total')} />
          </label>
          <label>
            Estado
            <select value={f.estado} onChange={poner('estado')}>
              {ESTADOS.map(([k, n]) => (
                <option key={k} value={k}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Notas internas (el cliente no las ve)
          <textarea rows={3} value={f.notas} onChange={poner('notas')} maxLength={2000} placeholder="Ej. PETG negro, 4 placas, entrega el viernes" />
        </label>

        <GestorFotos
          fotos={f.fotos}
          cambiar={(fotos) => setF((prev) => ({ ...prev, fotos }))}
          alSubiendo={setSubiendo}
          manejarError={manejarError}
          titulo="Fotos y referencias"
        />

        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando || subiendo}>
            {guardando ? 'Guardando…' : subiendo ? 'Subiendo fotos…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  )
}

export { nombreEstado }
