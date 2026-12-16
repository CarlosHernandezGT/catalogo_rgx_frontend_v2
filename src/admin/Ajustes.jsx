import { useState } from 'react'
import { api } from './api.js'
import GestorFotos from './GestorFotos.jsx'

// Aviso del catálogo, materiales con sus colores y limpieza de fotos sin usar.
export default function Ajustes({ ajustes, alGuardar, avisar, manejarError }) {
  return (
    <section className="adm-ajustes">
      <Aviso inicial={ajustes.aviso} alGuardar={alGuardar} avisar={avisar} manejarError={manejarError} />
      <Materiales inicial={ajustes.materiales} alGuardar={alGuardar} avisar={avisar} manejarError={manejarError} />
      <Vitrina inicial={ajustes.vitrina} alGuardar={alGuardar} avisar={avisar} manejarError={manejarError} />
      <Limpieza avisar={avisar} manejarError={manejarError} />
    </section>
  )
}

async function guardarAjuste(clave, valor, { alGuardar, avisar, manejarError }) {
  try {
    const v = await api(`/ajustes/${clave}`, { metodo: 'PUT', cuerpo: valor })
    alGuardar(clave, v)
    avisar('Guardado. El catálogo se actualiza en menos de un minuto.')
    return v
  } catch (err) {
    if (!manejarError(err)) avisar(err.message, true)
    return null
  }
}

function Aviso({ inicial, ...ctx }) {
  const [a, setA] = useState({ activo: false, texto: '', enlace: '', ...(inicial ?? {}) })
  return (
    <fieldset className="adm-bloque">
      <legend>Barra de avisos</legend>
      <p className="adm-ayuda">Una franja naranja arriba del catálogo. Ej. "Pedidos navideños hasta el 20 de diciembre".</p>
      <label>
        Texto
        <input value={a.texto} onChange={(e) => setA({ ...a, texto: e.target.value })} maxLength={160} placeholder="Pedidos navideños hasta el 20 de diciembre" />
      </label>
      <label>
        Enlace (opcional)
        <input value={a.enlace ?? ''} onChange={(e) => setA({ ...a, enlace: e.target.value })} placeholder="#/pedido o https://…" />
      </label>
      <label className="adm-check">
        <input type="checkbox" checked={a.activo} onChange={(e) => setA({ ...a, activo: e.target.checked })} />
        Mostrar el aviso
      </label>
      {a.activo && a.texto && <div className="adm-vista-aviso">{a.texto}</div>}
      <div className="adm-acciones">
        <button className="adm-btn primario" onClick={() => guardarAjuste('aviso', a, ctx).then((v) => v && setA(v))}>Guardar aviso</button>
      </div>
    </fieldset>
  )
}

// Materiales (PLA, PETG, …) y los colores que tienes de cada uno.
// En cada producto eliges el material y solo aparecen sus colores.
function Materiales({ inicial, ...ctx }) {
  const [materiales, setMateriales] = useState(inicial ?? [])
  const [abierto, setAbierto] = useState(inicial?.[0]?.nombre ?? null)
  const [nuevoMaterial, setNuevoMaterial] = useState('')

  const cambiarMaterial = (i, cambios) => setMateriales(materiales.map((m, n) => (n === i ? { ...m, ...cambios } : m)))

  function agregarMaterial(e) {
    e.preventDefault()
    const nombre = nuevoMaterial.trim()
    if (!nombre) return
    if (materiales.some((m) => m.nombre.toLowerCase() === nombre.toLowerCase())) return ctx.avisar('Ese material ya existe', true)
    setMateriales([...materiales, { nombre, colores: [] }])
    setAbierto(nombre)
    setNuevoMaterial('')
  }

  function quitarMaterial(i) {
    const m = materiales[i]
    if (!window.confirm(`¿Quitar ${m.nombre} y sus ${m.colores.length} colores? Los productos que lo usan conservarán el nombre, pero tendrás que elegir otro material al editarlos.`)) return
    setMateriales(materiales.filter((_, n) => n !== i))
  }

  return (
    <fieldset className="adm-bloque">
      <legend>Materiales y colores</legend>
      <p className="adm-ayuda">
        Carga tus materiales y los colores que tienes de cada uno. Al crear un producto eliges el material y solo aparecen sus colores.
        Si cambias el nombre de un color o material, vuelve a marcarlo en los productos que lo usaban.
      </p>

      <div className="adm-materiales">
        {materiales.map((m, i) => (
          <div key={i} className={abierto === m.nombre ? 'adm-material abierto' : 'adm-material'}>
            <div className="adm-material-cabeza">
              <button type="button" className="adm-material-titulo" onClick={() => setAbierto(abierto === m.nombre ? null : m.nombre)} aria-expanded={abierto === m.nombre}>
                <span className="adm-flecha">{abierto === m.nombre ? '▾' : '▸'}</span>
                <b>{m.nombre}</b>
                <span className="adm-material-muestras">
                  {m.colores.slice(0, 12).map((c) => (
                    <span key={c.nombre} className="adm-muestra" style={{ background: c.hex }} title={c.nombre} />
                  ))}
                </span>
                <span className="adm-meta">{m.colores.length} color{m.colores.length === 1 ? '' : 'es'}</span>
              </button>
              <button type="button" className="adm-btn peligro" onClick={() => quitarMaterial(i)} aria-label={`Quitar ${m.nombre}`}>Quitar</button>
            </div>

            {abierto === m.nombre && (
              <div className="adm-material-cuerpo">
                <label>
                  Nombre del material
                  <input
                    value={m.nombre}
                    maxLength={30}
                    onChange={(e) => {
                      cambiarMaterial(i, { nombre: e.target.value })
                      setAbierto(e.target.value)
                    }}
                  />
                </label>
                <ListaColores
                  colores={m.colores}
                  cambiar={(colores) => cambiarMaterial(i, { colores })}
                  avisar={ctx.avisar}
                  otros={materiales.filter((_, n) => n !== i)}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="adm-color nuevo" onSubmit={agregarMaterial}>
        <input value={nuevoMaterial} onChange={(e) => setNuevoMaterial(e.target.value)} placeholder="Nuevo material (ej. TPU, PLA Silk)" maxLength={30} />
        <button className="adm-btn">+ Agregar material</button>
      </form>

      <div className="adm-acciones">
        <button className="adm-btn primario" onClick={() => guardarAjuste('materiales', materiales, ctx).then((v) => v && setMateriales(v))}>
          Guardar materiales
        </button>
      </div>
    </fieldset>
  )
}

function ListaColores({ colores, cambiar, avisar, otros }) {
  const [nuevo, setNuevo] = useState({ nombre: '', hex: '#ff6a1a' })

  function agregar(e) {
    e.preventDefault()
    const nombre = nuevo.nombre.trim()
    if (!nombre) return
    if (colores.some((c) => c.nombre.toLowerCase() === nombre.toLowerCase())) return avisar('Ese color ya está en este material', true)
    cambiar([...colores, { nombre, hex: nuevo.hex }])
    setNuevo({ nombre: '', hex: nuevo.hex })
  }

  function copiarDe(nombreMaterial) {
    const origen = otros.find((m) => m.nombre === nombreMaterial)
    if (!origen) return
    const ya = new Set(colores.map((c) => c.nombre.toLowerCase()))
    const nuevos = origen.colores.filter((c) => !ya.has(c.nombre.toLowerCase()))
    cambiar([...colores, ...nuevos])
    avisar(`${nuevos.length} color(es) copiados de ${origen.nombre}`)
  }

  return (
    <>
      <div className="adm-paleta">
        {colores.length === 0 && <p className="adm-ayuda">Todavía no hay colores en este material.</p>}
        {colores.map((c, i) => (
          <div key={i} className="adm-color">
            <input
              type="color"
              value={c.hex}
              onChange={(e) => cambiar(colores.map((x, n) => (n === i ? { ...x, hex: e.target.value } : x)))}
              aria-label={`Color de ${c.nombre}`}
            />
            <input
              value={c.nombre}
              onChange={(e) => cambiar(colores.map((x, n) => (n === i ? { ...x, nombre: e.target.value } : x)))}
              maxLength={30}
              aria-label="Nombre del color"
            />
            <button type="button" className="adm-btn peligro" onClick={() => cambiar(colores.filter((_, n) => n !== i))} aria-label={`Quitar ${c.nombre}`}>✕</button>
          </div>
        ))}
      </div>
      <form className="adm-color nuevo" onSubmit={agregar}>
        <input type="color" value={nuevo.hex} onChange={(e) => setNuevo({ ...nuevo, hex: e.target.value })} aria-label="Color nuevo" />
        <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Nombre del color (ej. Azul marino)" maxLength={30} />
        <button className="adm-btn">+ Agregar color</button>
      </form>
      {otros.some((m) => m.colores.length) && (
        <label className="adm-copiar">
          Copiar colores de otro material
          <select value="" onChange={(e) => copiarDe(e.target.value)}>
            <option value="">Elegir…</option>
            {otros.filter((m) => m.colores.length).map((m) => (
              <option key={m.nombre} value={m.nombre}>{m.nombre} ({m.colores.length})</option>
            ))}
          </select>
        </label>
      )}
    </>
  )
}

// Sección "¿No encuentras lo que buscas?" del catálogo, con buscador de MakerWorld
function Vitrina({ inicial, ...ctx }) {
  const [v, setV] = useState({
    activo: false,
    titulo: '¿No encuentras lo que buscas?',
    texto: '',
    temas: [],
    destacados: [],
    ...(inicial ?? {}),
  })
  const [subiendo, setSubiendo] = useState(false)
  const cambiarLista = (clave, i, cambios) => setV({ ...v, [clave]: v[clave].map((x, n) => (n === i ? { ...x, ...cambios } : x)) })
  const quitar = (clave, i) => setV({ ...v, [clave]: v[clave].filter((_, n) => n !== i) })

  return (
    <fieldset className="adm-bloque">
      <legend>Vitrina de modelos (MakerWorld)</legend>
      <p className="adm-ayuda">
        Una sección del catálogo con un buscador que abre MakerWorld, botones de temas y tus modelos recomendados. El cliente copia el enlace del modelo y lo pega en "Pedido personalizado".
      </p>
      <p className="adm-aviso-licencia">
        Antes de vender la impresión de un modelo ajeno, revisa su licencia en MakerWorld: muchos solo permiten uso personal. En "Recomendados" pon solo modelos que tengas permiso de vender.
      </p>
      <label className="adm-check">
        <input type="checkbox" checked={v.activo} onChange={(e) => setV({ ...v, activo: e.target.checked })} />
        Mostrar la vitrina en el catálogo
      </label>
      <label>
        Título
        <input value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} maxLength={80} />
      </label>
      <label>
        Texto
        <textarea rows={2} value={v.texto} onChange={(e) => setV({ ...v, texto: e.target.value })} maxLength={300} />
      </label>

      <span className="adm-etiqueta">Botones de temas (búsquedas rápidas en MakerWorld)</span>
      <p className="adm-ayuda">La búsqueda en inglés suele dar más resultados (ej. "keychain" para llaveros).</p>
      <div className="adm-paleta">
        {v.temas.map((t, i) => (
          <div key={i} className="adm-color">
            <input value={t.nombre} onChange={(e) => cambiarLista('temas', i, { nombre: e.target.value })} placeholder="Botón (ej. Llaveros)" maxLength={30} />
            <input value={t.busqueda} onChange={(e) => cambiarLista('temas', i, { busqueda: e.target.value })} placeholder="Búsqueda (ej. keychain)" maxLength={60} />
            <button className="adm-btn peligro" onClick={() => quitar('temas', i)} aria-label={`Quitar ${t.nombre}`}>✕</button>
          </div>
        ))}
      </div>
      {v.temas.length < 12 && (
        <button className="adm-btn adm-inicio" onClick={() => setV({ ...v, temas: [...v.temas, { nombre: '', busqueda: '' }] })}>+ Agregar tema</button>
      )}

      <span className="adm-etiqueta">Recomendados para imprimir</span>
      <p className="adm-ayuda">Pega el enlace de la página del modelo. Para la foto, usa una de tu propia impresión.</p>
      <div className="adm-destacados">
        {v.destacados.map((d, i) => (
          <div key={i} className="adm-parte">
            <div className="adm-fila">
              <label>
                Título
                <input value={d.titulo} onChange={(e) => cambiarLista('destacados', i, { titulo: e.target.value })} maxLength={80} />
              </label>
              <label>
                Enlace del modelo
                <input value={d.enlace} onChange={(e) => cambiarLista('destacados', i, { enlace: e.target.value })} placeholder="https://makerworld.com/es/models/…" maxLength={300} />
              </label>
            </div>
            <label>
              Nota (opcional)
              <input value={d.nota ?? ''} onChange={(e) => cambiarLista('destacados', i, { nota: e.target.value })} placeholder="Ej. Disponible en varios colores, ~15 cm" maxLength={120} />
            </label>
            <GestorFotos
              fotos={d.foto ? [d.foto] : []}
              cambiar={(fotos) => cambiarLista('destacados', i, { foto: fotos[0] ?? null })}
              alSubiendo={setSubiendo}
              manejarError={ctx.manejarError}
              max={1}
              titulo="Foto"
            />
            <button className="adm-btn peligro adm-inicio" onClick={() => quitar('destacados', i)}>Quitar modelo</button>
          </div>
        ))}
      </div>
      {v.destacados.length < 12 && (
        <button
          className="adm-btn adm-inicio"
          onClick={() => setV({ ...v, destacados: [...v.destacados, { titulo: '', enlace: '', nota: '', foto: null }] })}
        >
          + Agregar modelo recomendado
        </button>
      )}

      <div className="adm-acciones">
        <button className="adm-btn primario" disabled={subiendo} onClick={() => guardarAjuste('vitrina', v, ctx).then((g) => g && setV(g))}>
          {subiendo ? 'Subiendo foto…' : 'Guardar vitrina'}
        </button>
      </div>
    </fieldset>
  )
}

function Limpieza({ avisar, manejarError }) {
  const [res, setRes] = useState(null)
  const [cargando, setCargando] = useState(false)

  async function buscar() {
    setCargando(true)
    try {
      setRes(await api('/fotos/huerfanas'))
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
    } finally {
      setCargando(false)
    }
  }

  async function borrar() {
    const n = res.huerfanas.length
    if (!window.confirm(`¿Borrar ${n} foto(s) de Supabase? No se puede deshacer.`)) return
    setCargando(true)
    try {
      const r = await api('/fotos/huerfanas', { metodo: 'DELETE', cuerpo: { rutas: res.huerfanas.map((f) => f.ruta) } })
      avisar(`${r.borradas} foto(s) borradas`)
      await buscar()
    } catch (err) {
      if (!manejarError(err)) avisar(err.message, true)
      setCargando(false)
    }
  }

  const peso = res ? res.huerfanas.reduce((s, f) => s + (f.bytes || 0), 0) : 0

  return (
    <fieldset className="adm-bloque">
      <legend>Limpieza de fotos</legend>
      <p className="adm-ayuda">
        Busca en Supabase las fotos que ya no usa ningún producto, trabajo ni pedido (por ejemplo, las que quitaste de un producto) para liberar espacio.
        Las fotos subidas en la última hora no se tocan, y el servidor vuelve a revisar antes de borrar.
      </p>
      <div className="adm-acciones inicio">
        <button className="adm-btn" onClick={buscar} disabled={cargando}>{cargando ? 'Revisando…' : 'Buscar fotos sin usar'}</button>
      </div>
      {res && (
        res.huerfanas.length === 0 ? (
          <p className="adm-ayuda">Todo en orden: las {res.total} fotos en Supabase están en uso.</p>
        ) : (
          <>
            <p className="adm-ayuda">
              {res.huerfanas.length} de {res.total} fotos no se usan ({(peso / 1024 / 1024).toFixed(2)} MB).
            </p>
            <div className="adm-miniaturas">
              {res.huerfanas.slice(0, 40).map((f) => (
                <figure key={f.ruta}>
                  <img src={f.url} alt="" loading="lazy" />
                  <figcaption>{f.ruta.split('/').pop()}</figcaption>
                </figure>
              ))}
            </div>
            <div className="adm-acciones inicio">
              <button className="adm-btn peligro" onClick={borrar} disabled={cargando}>Borrar {res.huerfanas.length} foto(s)</button>
            </div>
          </>
        )
      )}
    </fieldset>
  )
}
