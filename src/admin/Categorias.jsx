import { useState } from 'react'
import { api } from './api.js'

export default function Categorias({ categorias, recargar, avisar, manejarError }) {
  const [nueva, setNueva] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [texto, setTexto] = useState('')

  async function ejecutar(accion, mensajeOk) {
    try {
      await accion()
      avisar(mensajeOk)
      await recargar()
      return true
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
      return false
    }
  }

  async function crear(e) {
    e.preventDefault()
    const ok = await ejecutar(
      () => api('/categorias', { metodo: 'POST', cuerpo: { nombre: nueva } }),
      'Categoría creada'
    )
    if (ok) setNueva('')
  }

  async function renombrar(c) {
    const ok = await ejecutar(
      () => api(`/categorias/${c.id}`, { metodo: 'PUT', cuerpo: { nombre: texto } }),
      'Categoría renombrada'
    )
    if (ok) setEditandoId(null)
  }

  function borrar(c) {
    const aviso = c.productos
      ? `"${c.nombre}" tiene ${c.productos} producto(s). Se quitará de ellos, pero los productos no se borran. ¿Continuar?`
      : `¿Eliminar la categoría "${c.nombre}"?`
    if (!window.confirm(aviso)) return
    ejecutar(() => api(`/categorias/${c.id}`, { metodo: 'DELETE' }), 'Categoría eliminada')
  }

  return (
    <section>
      <form className="adm-barra" onSubmit={crear}>
        <input
          placeholder="Nueva categoría (ej. Cumpleaños)"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          maxLength={40}
          required
        />
        <button className="adm-btn primario">+ Agregar</button>
      </form>
      <p className="adm-ayuda">Cada categoría se convierte en un botón de filtro en el catálogo. "TODOS" siempre aparece solo.</p>

      {categorias.length === 0 ? (
        <p className="adm-vacio">Todavía no hay categorías.</p>
      ) : (
        <div className="adm-lista">
          {categorias.map((c) => (
            <article key={c.id} className="adm-item">
              <div className="adm-datos">
                {editandoId === c.id ? (
                  <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={40} autoFocus />
                ) : (
                  <h3>{c.nombre}</h3>
                )}
                <p className="adm-meta">{c.productos} producto(s)</p>
              </div>
              <div className="adm-botones">
                {editandoId === c.id ? (
                  <>
                    <button className="adm-btn primario" onClick={() => renombrar(c)}>Guardar</button>
                    <button className="adm-btn" onClick={() => setEditandoId(null)}>Cancelar</button>
                  </>
                ) : (
                  <>
                    <button className="adm-btn" onClick={() => { setEditandoId(c.id); setTexto(c.nombre) }}>Renombrar</button>
                    <button className="adm-btn peligro" onClick={() => borrar(c)}>Eliminar</button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
