import { useState } from 'react'

const VACIO = {
  nombre: '',
  material: '',
  dimensiones:'',
  descripcion: '',
  precio: '',
  descuento: 0,
  fotosTexto: '',
  categorias: [],
  disponible: true,
  orden: 0,
}

function desdeProducto(p) {
  return {
    nombre: p.nombre,
    material: p.material ?? '',
    dimensiones: p.dimensiones ?? '',
    descripcion: p.descripcion ?? '',
    precio: p.precio,
    descuento: p.descuento,
    fotosTexto: (p.fotos ?? []).join('\n'),
    categorias: p.categoria_ids ?? [],
    disponible: p.disponible,
    orden: p.orden,
  }
}

export default function FormProducto({ producto, categorias, siguienteOrden, alGuardar, alCancelar, guardando, error }) {
  const [f, setF] = useState(producto ? desdeProducto(producto) : { ...VACIO, orden: siguienteOrden })

  const poner = (campo) => (e) => setF({ ...f, [campo]: e.target.value })
  const fotos = f.fotosTexto.split('\n').map((s) => s.trim()).filter(Boolean)
  const precioFinal = Math.round(Number(f.precio || 0) * (100 - Number(f.descuento || 0))) / 100

  function alternarCategoria(id) {
    setF({
      ...f,
      categorias: f.categorias.includes(id) ? f.categorias.filter((c) => c !== id) : [...f.categorias, id],
    })
  }

  function enviar(e) {
    e.preventDefault()
    alGuardar({
      nombre: f.nombre,
      material: f.material,
      dimensiones: f.dimensiones,
      descripcion: f.descripcion,
      precio: Number(f.precio),
      descuento: Number(f.descuento || 0),
      fotos,
      categorias: f.categorias,
      disponible: f.disponible,
      orden: Number(f.orden || 0),
    })
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCancelar()}>
      <form className="adm-modal" onSubmit={enviar}>
        <h2>{producto ? 'Editar producto' : 'Nuevo producto'}</h2>

        <label>
          Nombre
          <input value={f.nombre} onChange={poner('nombre')} required maxLength={150} />
        </label>

        <div className="adm-fila">
          <label>
            Material
            <input value={f.material} onChange={poner('material')} placeholder="PLA+" />
          </label>
          <label>
            Orden
            <input type="number" value={f.orden} onChange={poner('orden')} />
          </label>
          <label>
          Medidas
          <input
            value={f.dimensiones}
            onChange={poner('dimensiones')}
            placeholder="10cm alto, 5cm ancho, 6cm profundo"
          />
        </label>
        </div>

        <label>
          Descripción
          <textarea rows={3} value={f.descripcion} onChange={poner('descripcion')} />
        </label>

        <div className="adm-fila">
          <label>
            Precio (Q)
            <input type="number" min="0" step="0.01" value={f.precio} onChange={poner('precio')} required />
          </label>
          <label>
            Descuento (%)
            <input type="number" min="0" max="100" step="1" value={f.descuento} onChange={poner('descuento')} />
          </label>
        </div>
        {Number(f.descuento) > 0 && f.precio !== '' && (
          <p className="adm-ayuda">Precio final para el cliente: <b>Q{precioFinal.toFixed(2)}</b></p>
        )}

        <label>
          Fotos (una ruta por línea; la primera es la principal)
          <textarea
            rows={4}
            value={f.fotosTexto}
            onChange={poner('fotosTexto')}
            placeholder={'/fotos/arbol-1.webp\n/fotos/arbol-2.webp'}
          />
        </label>
        <p className="adm-ayuda">
          Usa el nombre de un archivo que ya esté en <code>public/fotos</code> (empieza con <code>/fotos/</code>) o un enlace <code>https://</code>.
        </p>
        {fotos.length > 0 && (
          <div className="adm-miniaturas">
            {fotos.map((src) => (
              <img key={src} src={src} alt="" onError={(e) => (e.currentTarget.style.opacity = 0.25)} />
            ))}
          </div>
        )}

        <fieldset>
          <legend>Categorías</legend>
          {categorias.length === 0 && <p className="adm-ayuda">Aún no hay categorías. Crea una en la pestaña Categorías.</p>}
          <div className="adm-checks">
            {categorias.map((c) => (
              <label key={c.id} className="adm-check">
                <input type="checkbox" checked={f.categorias.includes(c.id)} onChange={() => alternarCategoria(c.id)} />
                {c.nombre}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="adm-check">
          <input
            type="checkbox"
            checked={f.disponible}
            onChange={(e) => setF({ ...f, disponible: e.target.checked })}
          />
          Disponible (si no, se muestra como "Agotado")
        </label>

        {error && <p className="adm-error">{error}</p>}

        <div className="adm-acciones">
          <button type="button" className="adm-btn" onClick={alCancelar}>Cancelar</button>
          <button className="adm-btn primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  )
}
