import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { precioUnitario } from '../lib/formato.js'
import { hoyInput } from './fechas.js'

export const METODOS = [
  ['efectivo', 'Efectivo'],
  ['transferencia', 'Transferencia'],
  ['deposito', 'Depósito'],
  ['tarjeta', 'Tarjeta'],
  ['otro', 'Otro'],
]

const q = (n) => `Q${(Number(n) || 0).toFixed(2)}`
const PERSONALIZADA = 'personalizada'

const renglonVacio = () => ({ producto: '', descripcion: '', cantidad: 1, lista: '', cobrado: '' })

// Registrar o editar una venta. "inicial" sirve para abrir el formulario desde un pedido.
export default function FormVenta({ venta, inicial, productos, motivos, alCerrar, alGuardar, manejarError, entregar = false }) {
  const [f, setF] = useState(() => {
    const base = venta ?? inicial ?? {}
    return {
      fecha: base.fecha ?? hoyInput(),
      cliente: base.cliente ?? '',
      metodo_pago: base.metodo_pago ?? 'efectivo',
      especial: base.tipo_precio === 'especial',
      motivo_precio: base.motivo_precio ?? '',
      notas: base.notas ?? '',
      pedido_id: base.pedido_id ?? null,
      items: base.items?.length
        ? base.items.map((it) => ({
            producto: it.producto_id ? String(it.producto_id) : PERSONALIZADA,
            descripcion: it.descripcion ?? '',
            cantidad: it.cantidad ?? 1,
            lista: it.precio_lista ?? it.precio_unitario ?? '',
            cobrado: it.precio_unitario ?? '',
          }))
        : [renglonVacio()],
    }
  })
  const [marcarEntregado, setMarcarEntregado] = useState(Boolean(inicial?.pedido_id))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])

  const porId = useMemo(() => new Map(productos.map((p) => [String(p.id), p])), [productos])

  function cambiarRenglon(i, cambios) {
    setF((prev) => {
      const items = prev.items.map((it, n) => {
        if (n !== i) return it
        const nuevo = { ...it, ...cambios }
        const p = porId.get(nuevo.producto)
        // Con un producto del catálogo, el precio normal sale solo (incluye oferta y precio por cantidad)
        if (p && ('producto' in cambios || 'cantidad' in cambios)) {
          const precio = precioUnitario(p, Number(nuevo.cantidad) || 1)
          if ('producto' in cambios) nuevo.descripcion = p.nombre
          nuevo.lista = precio
          if (!prev.especial || 'producto' in cambios) nuevo.cobrado = precio
        }
        if ('producto' in cambios && cambios.producto === PERSONALIZADA) {
          nuevo.descripcion = ''
          nuevo.lista = ''
          nuevo.cobrado = ''
        }
        // Sin precio especial, lo cobrado es igual al precio normal
        if (!prev.especial && 'lista' in cambios) nuevo.cobrado = cambios.lista
        return nuevo
      })
      return { ...prev, items }
    })
  }

  function alternarEspecial(activo) {
    setF((prev) => ({
      ...prev,
      especial: activo,
      motivo_precio: activo ? prev.motivo_precio || motivos[0] || '' : '',
      // Al quitar el precio especial, se vuelve a cobrar el precio normal
      items: activo ? prev.items : prev.items.map((it) => ({ ...it, cobrado: it.lista })),
    }))
  }

  function aplicarPorcentaje(pct) {
    setF((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.lista === '' ? it : { ...it, cobrado: Math.round(Number(it.lista) * (100 - pct)) / 100 }
      ),
    }))
  }

  const total = f.items.reduce((s, it) => s + (Number(it.cobrado) || 0) * (Number(it.cantidad) || 0), 0)
  const totalNormal = f.items.reduce((s, it) => s + (Number(it.lista === '' ? it.cobrado : it.lista) || 0) * (Number(it.cantidad) || 0), 0)
  const descuento = Math.max(0, totalNormal - total)

  async function guardar(e) {
    e.preventDefault()
    setError('')
    const items = f.items
      .filter((it) => it.producto || it.descripcion)
      .map((it) => ({
        producto_id: it.producto && it.producto !== PERSONALIZADA ? Number(it.producto) : null,
        descripcion: it.descripcion,
        cantidad: Number(it.cantidad),
        precio_lista: it.lista === '' ? null : Number(it.lista),
        precio_unitario: f.especial ? Number(it.cobrado) : Number(it.lista === '' ? it.cobrado : it.lista),
      }))
    const cuerpo = {
      fecha: f.fecha, cliente: f.cliente, metodo_pago: f.metodo_pago,
      tipo_precio: f.especial ? 'especial' : 'normal', motivo_precio: f.motivo_precio,
      notas: f.notas, pedido_id: f.pedido_id, items,
    }
    setGuardando(true)
    try {
      const guardada = venta
        ? await api(`/ventas/${venta.id}`, { metodo: 'PUT', cuerpo })
        : await api('/ventas', { metodo: 'POST', cuerpo })
      await alGuardar(guardada, { marcarEntregado })
    } catch (err) {
      if (!manejarError(err)) setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal adm-modal-ancho" onSubmit={guardar}>
        <h2>{venta ? `Venta #${venta.id}` : 'Registrar venta'}</h2>
        {f.pedido_id && (
          <p className="adm-ayuda">
            Viene del pedido #{f.pedido_id}.{entregar && ' El pedido no tiene total: ponle el precio para registrar la venta y marcarlo como entregado.'}
          </p>
        )}

        <div className="adm-fila tres">
          <label>
            Fecha
            <input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required />
          </label>
          <label>
            Cliente (opcional)
            <input value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value })} maxLength={80} />
          </label>
          <label>
            Forma de pago
            <select value={f.metodo_pago} onChange={(e) => setF({ ...f, metodo_pago: e.target.value })}>
              {METODOS.map(([k, n]) => (
                <option key={k} value={k}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="adm-especial">
          <label className="adm-check">
            <input type="checkbox" checked={f.especial} onChange={(e) => alternarEspecial(e.target.checked)} />
            Precio especial (amigo, familia, conocidos…)
          </label>
          {f.especial && (
            <div className="adm-especial-opciones">
              <select value={f.motivo_precio} onChange={(e) => setF({ ...f, motivo_precio: e.target.value })} aria-label="Motivo">
                {motivos.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <span className="adm-meta">Rebajar a todo:</span>
              {[10, 15, 20, 25].map((pct) => (
                <button key={pct} type="button" className="adm-btn" onClick={() => aplicarPorcentaje(pct)}>-{pct}%</button>
              ))}
            </div>
          )}
        </div>

        <div className="adm-renglones">
          <div className={f.especial ? 'adm-renglon cabecera especial' : 'adm-renglon cabecera'}>
            <span>Producto</span>
            <span>Cant.</span>
            <span>{f.especial ? 'Normal c/u' : 'Precio c/u'}</span>
            {f.especial && <span>Cobrado c/u</span>}
            <span>Subtotal</span>
            <span />
          </div>
          {f.items.map((it, i) => (
            <div key={i} className={f.especial ? 'adm-renglon especial' : 'adm-renglon'}>
              <div className="adm-renglon-prod">
                <select value={it.producto} onChange={(e) => cambiarRenglon(i, { producto: e.target.value })} aria-label="Producto">
                  <option value="">Elegir…</option>
                  <option value={PERSONALIZADA}>Pieza personalizada / otro</option>
                  {productos.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
                {it.producto === PERSONALIZADA && (
                  <input value={it.descripcion} onChange={(e) => cambiarRenglon(i, { descripcion: e.target.value })} placeholder="Qué vendiste" maxLength={200} required />
                )}
              </div>
              <input type="number" min="1" value={it.cantidad} onChange={(e) => cambiarRenglon(i, { cantidad: e.target.value })} aria-label="Cantidad" required />
              <input type="number" min="0" step="0.01" value={it.lista} onChange={(e) => cambiarRenglon(i, { lista: e.target.value })} aria-label="Precio normal" required />
              {f.especial && (
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={it.cobrado}
                  onChange={(e) => cambiarRenglon(i, { cobrado: e.target.value })}
                  aria-label="Precio cobrado"
                  className={Number(it.cobrado) < Number(it.lista) ? 'adm-rebajado' : ''}
                  required
                />
              )}
              <b className="adm-subtotal">{q((Number(f.especial ? it.cobrado : it.lista) || 0) * (Number(it.cantidad) || 0))}</b>
              <button
                type="button"
                className="adm-btn peligro"
                onClick={() => setF((prev) => ({ ...prev, items: prev.items.length > 1 ? prev.items.filter((_, n) => n !== i) : [renglonVacio()] }))}
                aria-label="Quitar renglón"
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="adm-btn" onClick={() => setF((prev) => ({ ...prev, items: [...prev.items, renglonVacio()] }))}>
            + Agregar renglón
          </button>
        </div>

        <div className="adm-total-venta">
          {f.especial && descuento > 0 && (
            <span className="adm-meta">Precio normal {q(totalNormal)} · descuento {q(descuento)}</span>
          )}
          <span>Total cobrado <b>{q(total)}</b></span>
        </div>

        <label>
          Notas (opcional)
          <textarea rows={2} value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} maxLength={1000} />
        </label>

        {inicial?.pedido_id && !venta && (
          <label className="adm-check">
            <input type="checkbox" checked={marcarEntregado} onChange={(e) => setMarcarEntregado(e.target.checked)} />
            Marcar el pedido #{inicial.pedido_id} como entregado
          </label>
        )}

        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar venta'}</button>
        </div>
      </form>
    </div>
  )
}
