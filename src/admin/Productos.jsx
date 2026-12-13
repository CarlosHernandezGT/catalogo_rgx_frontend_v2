import { useState } from 'react'
import { api } from './api.js'
import FormProducto from './FormProducto.jsx'

export default function Productos({ productos, categorias, recargar, avisar, manejarError }) {
  const [editando, setEditando] = useState(null) // null | 'nuevo' | producto
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [dtoCat, setDtoCat] = useState('')
  const [dtoPct, setDtoPct] = useState('')

  const siguienteOrden = productos.length ? Math.max(...productos.map((p) => p.orden)) + 1 : 1

  async function guardar(datos) {
    setGuardando(true)
    setErrorForm('')
    try {
      if (editando === 'nuevo') {
        await api('/productos', { metodo: 'POST', cuerpo: datos })
        avisar('Producto creado')
      } else {
        await api(`/productos/${editando.id}`, { metodo: 'PUT', cuerpo: datos })
        avisar('Producto actualizado')
      }
      setEditando(null)
      await recargar()
    } catch (err) {
      if (!manejarError(err)) setErrorForm(err.message)
    } finally {
      setGuardando(false)
    }
  }

  async function alternarDisponible(p) {
    try {
      await api(`/productos/${p.id}`, { metodo: 'PATCH', cuerpo: { disponible: !p.disponible } })
      await recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  async function borrar(p) {
    if (!window.confirm(`¿Eliminar "${p.nombre}"? Esta acción no se puede deshacer.`)) return
    try {
      await api(`/productos/${p.id}`, { metodo: 'DELETE' })
      avisar('Producto eliminado')
      await recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  async function aplicarDescuento(e) {
    e.preventDefault()
    const alcance = dtoCat === '' ? 'TODOS los productos' : `la categoría "${categorias.find((c) => String(c.id) === dtoCat)?.nombre}"`
    const texto = Number(dtoPct) === 0 ? `¿Quitar el descuento a ${alcance}?` : `¿Aplicar ${dtoPct}% de descuento a ${alcance}?`
    if (!window.confirm(texto)) return
    try {
      const r = await api('/descuentos', {
        metodo: 'POST',
        cuerpo: { porcentaje: Number(dtoPct), categoria_id: dtoCat === '' ? null : Number(dtoCat) },
      })
      avisar(`Descuento aplicado a ${r.actualizados} producto(s)`)
      setDtoPct('')
      await recargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  return (
    <section>
      <div className="adm-barra">
        <button className="adm-btn primario" onClick={() => { setErrorForm(''); setEditando('nuevo') }}>
          + Nuevo producto
        </button>

        <form className="adm-descuento" onSubmit={aplicarDescuento}>
          <span>Descuento masivo:</span>
          <select value={dtoCat} onChange={(e) => setDtoCat(e.target.value)}>
            <option value="">Todos los productos</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="%"
            value={dtoPct}
            onChange={(e) => setDtoPct(e.target.value)}
            required
          />
          <button className="adm-btn">Aplicar</button>
        </form>
      </div>
      <p className="adm-ayuda">Para quitar descuentos pon 0 en el descuento masivo.</p>

      {productos.length === 0 ? (
        <p className="adm-vacio">Todavía no hay productos.</p>
      ) : (
        <div className="adm-lista">
          {productos.map((p) => (
            <article key={p.id} className={p.disponible ? 'adm-item' : 'adm-item agotado'}>
              {p.fotos[0] ? <img src={p.fotos[0]} alt="" /> : <div className="adm-sinfoto">Sin foto</div>}
              <div className="adm-datos">
                <h3>{p.nombre}</h3>
                <p className="adm-precio">
                  {p.descuento > 0 ? (
                    <>
                      <s>Q{p.precio.toFixed(2)}</s> <b>Q{p.precio_final.toFixed(2)}</b>
                      <span className="adm-badge">-{p.descuento}%</span>
                    </>
                  ) : (
                    <b>Q{p.precio.toFixed(2)}</b>
                  )}
                </p>
                <p className="adm-meta">
                  {p.categorias.length ? p.categorias.join(', ') : 'Sin categoría'} · {p.fotos.length} foto(s) · orden {p.orden}
                </p>
              </div>
              <div className="adm-botones">
                <button className="adm-btn" onClick={() => alternarDisponible(p)}>
                  {p.disponible ? 'Marcar agotado' : 'Marcar disponible'}
                </button>
                <button className="adm-btn" onClick={() => { setErrorForm(''); setEditando(p) }}>Editar</button>
                <button className="adm-btn peligro" onClick={() => borrar(p)}>Eliminar</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editando && (
        <FormProducto
          key={editando === 'nuevo' ? 'nuevo' : editando.id}
          producto={editando === 'nuevo' ? null : editando}
          categorias={categorias}
          siguienteOrden={siguienteOrden}
          alGuardar={guardar}
          alCancelar={() => setEditando(null)}
          guardando={guardando}
          error={errorForm}
        />
      )}
    </section>
  )
}
