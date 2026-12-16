import { useMemo, useState } from 'react'
import { api } from './api.js'
import FormProducto from './FormProducto.jsx'
import { etiquetaDescuento } from '../lib/formato.js'
import { finDelDia, hoyInput, fechaLegible } from './fechas.js'

export default function Productos({ productos, categorias, materiales, recargar, avisar, manejarError }) {
  const [editando, setEditando] = useState(null) // null | 'nuevo' | producto
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [dtoCat, setDtoCat] = useState('')
  const [dtoPct, setDtoPct] = useState('')
  const [dtoTipo, setDtoTipo] = useState('%')
  const [dtoHasta, setDtoHasta] = useState('')
  const [copiaDe, setCopiaDe] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroCat, setFiltroCat] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')

  const stats = useMemo(
    () => ({
      total: productos.length,
      disponibles: productos.filter((p) => p.disponible).length,
      agotados: productos.filter((p) => !p.disponible).length,
      ofertas: productos.filter((p) => p.precio_final < p.precio).length,
      sinFoto: productos.filter((p) => !p.fotos?.length).length,
    }),
    [productos]
  )

  const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

  const lista = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    return productos.filter(
      (p) =>
        (!q || sinTildes(`${p.nombre} ${p.material ?? ''} ${p.descripcion ?? ''}`).includes(q)) &&
        (filtroCat === '' || (filtroCat === 'sin' ? !p.categoria_ids?.length : p.categoria_ids?.includes(Number(filtroCat)))) &&
        (filtroEstado === '' ||
          (filtroEstado === 'disponible' && p.disponible) ||
          (filtroEstado === 'agotado' && !p.disponible) ||
          (filtroEstado === 'oferta' && p.precio_final < p.precio) ||
          (filtroEstado === 'sinfoto' && !p.fotos?.length))
    )
  }, [productos, busqueda, filtroCat, filtroEstado])

  function abrirNuevo(base = null) {
    setErrorForm('')
    setCopiaDe(base)
    setEditando('nuevo')
  }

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
    const cantidad = dtoTipo === '%' ? `${dtoPct}%` : `Q${Number(dtoPct).toFixed(2)}`
    const fin = dtoHasta ? ` hasta el ${dtoHasta.split('-').reverse().join('/')}` : ' sin fecha de fin'
    const texto = Number(dtoPct) === 0 ? `¿Quitar todos los descuentos a ${alcance}?` : `¿Aplicar ${cantidad} de descuento a ${alcance}${fin}?`
    if (!window.confirm(texto)) return
    try {
      const r = await api('/descuentos', {
        metodo: 'POST',
        cuerpo: {
          ...(dtoTipo === '%' ? { porcentaje: Number(dtoPct) } : { monto: Number(dtoPct) }),
          categoria_id: dtoCat === '' ? null : Number(dtoCat),
          hasta: finDelDia(dtoHasta),
        },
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
        <button className="adm-btn primario" onClick={() => abrirNuevo()}>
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
          <select value={dtoTipo} onChange={(e) => setDtoTipo(e.target.value)} aria-label="Tipo de descuento">
            <option value="%">%</option>
            <option value="Q">Q</option>
          </select>
          <input
            type="number"
            min="0"
            max={dtoTipo === '%' ? 100 : undefined}
            step={dtoTipo === '%' ? 1 : 0.01}
            placeholder={dtoTipo}
            value={dtoPct}
            onChange={(e) => setDtoPct(e.target.value)}
            required
          />
          <input type="date" min={hoyInput()} value={dtoHasta} onChange={(e) => setDtoHasta(e.target.value)} title="Hasta (opcional)" aria-label="Válido hasta (opcional)" className="adm-fecha" />
          <button className="adm-btn">Aplicar</button>
        </form>
      </div>
      <p className="adm-ayuda">Para quitar descuentos pon 0 en el descuento masivo. La fecha es opcional: ese día a medianoche vuelve solo el precio normal.</p>

      <div className="adm-stats">
        {[
          ['Total', stats.total, ''],
          ['Disponibles', stats.disponibles, 'disponible'],
          ['Agotados', stats.agotados, 'agotado'],
          ['En oferta', stats.ofertas, 'oferta'],
          ['Sin foto', stats.sinFoto, 'sinfoto'],
        ].map(([nombre, n, filtro]) => (
          <button
            key={nombre}
            className={filtroEstado === filtro ? 'adm-stat activa' : 'adm-stat'}
            onClick={() => setFiltroEstado(filtro)}
          >
            <b>{n}</b>
            <span>{nombre}</span>
          </button>
        ))}
      </div>

      <div className="adm-filtros">
        <input
          type="search"
          placeholder="Buscar por nombre, material o descripción…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select value={filtroCat} onChange={(e) => setFiltroCat(e.target.value)}>
          <option value="">Todas las categorías</option>
          <option value="sin">Sin categoría</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {productos.length === 0 ? (
        <p className="adm-vacio">Todavía no hay productos.</p>
      ) : lista.length === 0 ? (
        <p className="adm-vacio">
          Ningún producto coincide con el filtro.{' '}
          <button className="adm-btn" onClick={() => { setBusqueda(''); setFiltroCat(''); setFiltroEstado('') }}>Quitar filtros</button>
        </p>
      ) : (
        <div className="adm-lista">
          {lista.map((p) => (
            <article key={p.id} className={p.disponible ? 'adm-item' : 'adm-item agotado'}>
              {p.fotos[0] ? <img src={p.fotos[0]} alt="" /> : <div className="adm-sinfoto">Sin foto</div>}
              <div className="adm-datos">
                <h3>{p.nombre}</h3>
                <p className="adm-precio">
                  {p.precio_final < p.precio ? (
                    <>
                      <s>Q{p.precio.toFixed(2)}</s> <b>Q{p.precio_final.toFixed(2)}</b>
                      <span className="adm-badge">{etiquetaDescuento(p)}</span>
                    </>
                  ) : (
                    <b>Q{p.precio.toFixed(2)}</b>
                  )}
                  {p.precio_final < p.precio && p.descuento_hasta && (
                    <span className="adm-hasta">hasta {fechaLegible(p.descuento_hasta)}</span>
                  )}
                  {p.precio_final === p.precio && (p.descuento > 0 || p.descuento_monto > 0) && p.descuento_hasta && (
                    <span className="adm-hasta vencido">promo vencida el {fechaLegible(p.descuento_hasta)}</span>
                  )}
                  {p.precio_mayoreo != null && (
                    <span className="adm-mayoreo">{p.cantidad_mayoreo}+: Q{p.precio_mayoreo.toFixed(2)} c/u</span>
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
                <button className="adm-btn" onClick={() => { setErrorForm(''); setCopiaDe(null); setEditando(p) }}>Editar</button>
                <button className="adm-btn" onClick={() => abrirNuevo(p)} title="Crear un producto nuevo con estos mismos datos">Duplicar</button>
                <a className="adm-btn" href={`/#/producto/${p.id}`} target="_blank" rel="noreferrer">Ver</a>
                <button className="adm-btn peligro" onClick={() => borrar(p)}>Eliminar</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editando && (
        <FormProducto
          key={editando === 'nuevo' ? `nuevo-${copiaDe?.id ?? ''}` : editando.id}
          producto={editando === 'nuevo' ? null : editando}
          copiaDe={editando === 'nuevo' ? copiaDe : null}
          materiales={materiales}
          manejarError={manejarError}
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
