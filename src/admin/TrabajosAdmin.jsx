import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'
import GestorFotos from './GestorFotos.jsx'

// Galería "Trabajos entregados" del catálogo: fotos reales de pedidos que ya entregaste.
export default function TrabajosAdmin({ avisar, manejarError }) {
  const [trabajos, setTrabajos] = useState(null)
  const [editando, setEditando] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setTrabajos(await api('/trabajos'))
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }, [avisar, manejarError])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function accion(fn, ok) {
    try {
      await fn()
      if (ok) avisar(ok)
      await cargar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    }
  }

  if (!trabajos) return <p className="adm-vacio">Cargando…</p>

  return (
    <section>
      <div className="adm-barra">
        <button className="adm-btn primario" onClick={() => setEditando('nuevo')}>+ Agregar trabajo</button>
      </div>
      <p className="adm-ayuda">
        Fotos reales de pedidos que ya entregaste. Aparecen en el catálogo en la sección "Trabajos entregados" (si no hay ninguno visible, la sección no se muestra).
      </p>

      {trabajos.length === 0 ? (
        <p className="adm-vacio">Todavía no hay trabajos.</p>
      ) : (
        <div className="adm-lista">
          {trabajos.map((t) => (
            <article key={t.id} className={t.visible ? 'adm-item' : 'adm-item agotado'}>
              <img src={t.fotos?.[0] ?? t.foto} alt="" />
              <div className="adm-datos">
                <h3>{t.titulo}</h3>
                <p className="adm-meta">{t.visible ? 'Visible' : 'Oculto'} · orden {t.orden} · {(t.fotos?.length || 1)} foto{(t.fotos?.length || 1) > 1 ? 's' : ''}{t.descripcion ? ` · ${t.descripcion}` : ''}</p>
              </div>
              <div className="adm-botones">
                <button className="adm-btn" onClick={() => accion(() => api(`/trabajos/${t.id}`, { metodo: 'PUT', cuerpo: { ...t, visible: !t.visible } }))}>
                  {t.visible ? 'Ocultar' : 'Mostrar'}
                </button>
                <button className="adm-btn" onClick={() => setEditando(t)}>Editar</button>
                <button
                  className="adm-btn peligro"
                  onClick={() => window.confirm(`¿Eliminar "${t.titulo}"?`) && accion(() => api(`/trabajos/${t.id}`, { metodo: 'DELETE' }), 'Trabajo eliminado')}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editando && (
        <FormTrabajo
          trabajo={editando === 'nuevo' ? null : editando}
          siguienteOrden={trabajos.length ? Math.max(...trabajos.map((t) => t.orden)) + 1 : 1}
          alCerrar={() => setEditando(null)}
          alGuardar={(cuerpo) =>
            accion(async () => {
              if (editando === 'nuevo') await api('/trabajos', { metodo: 'POST', cuerpo })
              else await api(`/trabajos/${editando.id}`, { metodo: 'PUT', cuerpo })
              setEditando(null)
            }, 'Trabajo guardado')
          }
          manejarError={manejarError}
        />
      )}
    </section>
  )
}

function FormTrabajo({ trabajo, siguienteOrden, alCerrar, alGuardar, manejarError }) {
  const [f, setF] = useState(
    trabajo
      ? { ...trabajo, fotos: trabajo.fotos?.length ? trabajo.fotos : trabajo.foto ? [trabajo.foto] : [] }
      : { titulo: '', descripcion: '', fotos: [], visible: true, orden: siguienteOrden }
  )
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])

  function enviar(e) {
    e.preventDefault()
    if (subiendo) return
    if (!f.fotos.length) return setError('Sube al menos una foto')
    alGuardar({ ...f, orden: Number(f.orden || 0) })
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <form className="adm-modal" onSubmit={enviar}>
        <h2>{trabajo ? 'Editar trabajo' : 'Agregar trabajo'}</h2>
        <label>
          Título
          <input value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} required maxLength={120} placeholder="Esferas navideñas para la familia López" />
        </label>
        <label>
          Descripción (opcional)
          <textarea rows={2} value={f.descripcion ?? ''} onChange={(e) => setF({ ...f, descripcion: e.target.value })} maxLength={500} />
        </label>
        <GestorFotos
          fotos={f.fotos}
          cambiar={(fotos) => setF((prev) => ({ ...prev, fotos }))}
          alSubiendo={setSubiendo}
          manejarError={manejarError}
          max={3}
          titulo="Fotos · la primera es la portada"
        />
        <div className="adm-fila">
          <label>
            Orden
            <input type="number" value={f.orden} onChange={(e) => setF({ ...f, orden: e.target.value })} />
          </label>
          <label className="adm-check">
            <input type="checkbox" checked={f.visible} onChange={(e) => setF({ ...f, visible: e.target.checked })} />
            Visible en el catálogo
          </label>
        </div>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCerrar}>Cancelar</button>
          <button className="adm-btn primario" disabled={subiendo}>{subiendo ? 'Subiendo fotos…' : 'Guardar'}</button>
        </div>
      </form>
    </div>
  )
}
