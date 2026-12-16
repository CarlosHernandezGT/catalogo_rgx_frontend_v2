import { useEffect, useState } from 'react'
import GestorFotos from './GestorFotos.jsx'

const VACIO = {
  nombre: '',
  material: '',
  dimensiones:'',
  descripcion: '',
  precio: '',
  descuento: 0,
  descuento_monto: 0,
  precio_mayoreo: '',
  cantidad_mayoreo: 2,
  fotos: [],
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
    descuento_monto: p.descuento_monto ?? 0,
    precio_mayoreo: p.precio_mayoreo ?? '',
    cantidad_mayoreo: p.cantidad_mayoreo ?? 2,
    fotos: [...(p.fotos ?? [])],
    categorias: p.categoria_ids ?? [],
    disponible: p.disponible,
    orden: p.orden,
  }
}

export default function FormProducto({ producto, copiaDe, manejarError, categorias, siguienteOrden, alGuardar, alCancelar, guardando, error }) {
  const [f, setF] = useState(() => {
    if (producto) return desdeProducto(producto)
    if (copiaDe) return { ...desdeProducto(copiaDe), nombre: `${copiaDe.nombre} (copia)`, orden: siguienteOrden }
    return { ...VACIO, orden: siguienteOrden }
  })

  // Esc cierra el formulario
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCancelar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCancelar])

  const poner = (campo) => (e) => setF({ ...f, [campo]: e.target.value })
  const [subiendoFotos, setSubiendoFotos] = useState(false)
  const precioFinal = Math.max(
    0,
    Math.round(Number(f.precio || 0) * (100 - Number(f.descuento || 0))) / 100 - Number(f.descuento_monto || 0)
  )
  const hayDescuento = Number(f.descuento) > 0 || Number(f.descuento_monto) > 0

  function alternarCategoria(id) {
    setF({
      ...f,
      categorias: f.categorias.includes(id) ? f.categorias.filter((c) => c !== id) : [...f.categorias, id],
    })
  }

  function enviar(e) {
    e.preventDefault()
    if (subiendoFotos) return
    alGuardar({
      nombre: f.nombre,
      material: f.material,
      dimensiones: f.dimensiones,
      descripcion: f.descripcion,
      precio: Number(f.precio),
      descuento: Number(f.descuento || 0),
      descuento_monto: Number(f.descuento_monto || 0),
      precio_mayoreo: f.precio_mayoreo === '' ? null : Number(f.precio_mayoreo),
      cantidad_mayoreo: Number(f.cantidad_mayoreo || 2),
      fotos: f.fotos,
      categorias: f.categorias,
      disponible: f.disponible,
      orden: Number(f.orden || 0),
    })
  }

  return (
    <div className="adm-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCancelar()}>
      <form className="adm-modal" onSubmit={enviar}>
        <h2>{producto ? 'Editar producto' : copiaDe ? 'Duplicar producto' : 'Nuevo producto'}</h2>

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
        </div>

        <label>
          Medidas
          <input
            value={f.dimensiones}
            onChange={poner('dimensiones')}
            placeholder="10cm alto, 5cm ancho, 6cm profundo"
          />
        </label>

        <label>
          Descripción
          <textarea rows={3} value={f.descripcion} onChange={poner('descripcion')} />
        </label>

        <div className="adm-fila tres">
          <label>
            Precio (Q)
            <input type="number" min="0" step="0.01" value={f.precio} onChange={poner('precio')} required />
          </label>
          <label>
            Descuento (%)
            <input type="number" min="0" max="100" step="1" value={f.descuento} onChange={poner('descuento')} />
          </label>
          <label>
            Descuento (Q)
            <input type="number" min="0" step="0.01" value={f.descuento_monto} onChange={poner('descuento_monto')} />
          </label>
        </div>
        {hayDescuento && f.precio !== '' && (
          <p className="adm-ayuda">
            Precio final para el cliente: <b>Q{precioFinal.toFixed(2)}</b> (el precio normal se muestra tachado).
            Usa uno de los dos descuentos; si pones ambos, primero se aplica el % y luego los Q.
          </p>
        )}

        <div className="adm-fila">
          <label>
            Precio por cantidad (Q c/u)
            <input
              type="number"
              min="0"
              step="0.01"
              value={f.precio_mayoreo}
              onChange={poner('precio_mayoreo')}
              placeholder="Vacío = no aplica"
            />
          </label>
          <label>
            A partir de (unidades)
            <input type="number" min="2" max="999" step="1" value={f.cantidad_mayoreo} onChange={poner('cantidad_mayoreo')} />
          </label>
        </div>
        {f.precio_mayoreo !== '' && f.precio !== '' && (
          <p className="adm-ayuda">
            {Number(f.precio_mayoreo) < precioFinal ? (
              <>Al llevar {f.cantidad_mayoreo || 2} o más, cada uno cuesta <b>Q{Number(f.precio_mayoreo).toFixed(2)}</b> en vez de Q{precioFinal.toFixed(2)}.</>
            ) : (
              <span className="adm-error">El precio por cantidad debe ser menor que el precio final (Q{precioFinal.toFixed(2)}); si no, no se aplica.</span>
            )}
          </p>
        )}

        <GestorFotos
          fotos={f.fotos}
          cambiar={(fotos) => setF((prev) => ({ ...prev, fotos }))}
          alSubiendo={setSubiendoFotos}
          manejarError={manejarError}
        />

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
          <button className="adm-btn primario" disabled={guardando || subiendoFotos}>
            {guardando ? 'Guardando…' : subiendoFotos ? 'Subiendo fotos…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  )
}
