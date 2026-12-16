import { useEffect, useState } from 'react'
import GestorFotos from './GestorFotos.jsx'
import CasillasMedidas from '../components/CasillasMedidas.jsx'
import { componerMedidas, parsearMedidas, MEDIDAS_VACIAS } from '../lib/medidas.js'
import { finDelDia, aFechaInput } from './fechas.js'

const VACIO = {
  nombre: '',
  material: '',
  medidas: { ...MEDIDAS_VACIAS, anterior: '' },
  colores: [],
  personalizable: false,
  texto_etiqueta: '',
  descuento_hasta: '',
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
    medidas: parsearMedidas(p.dimensiones),
    colores: p.colores ?? [],
    personalizable: Boolean(p.personalizable),
    texto_etiqueta: p.texto_etiqueta ?? '',
    descuento_hasta: aFechaInput(p.descuento_hasta),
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

export default function FormProducto({ producto, copiaDe, manejarError, materiales = [], categorias, siguienteOrden, alGuardar, alCancelar, guardando, error }) {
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

  // Colores disponibles = los del material elegido
  const materialElegido = materiales.find((m) => m.nombre.toLowerCase() === f.material.trim().toLowerCase())
  const colores = materialElegido?.colores ?? []
  const materialFueraDeLista = f.material.trim() !== '' && !materialElegido

  function elegirMaterial(nombre) {
    const m = materiales.find((x) => x.nombre === nombre)
    const disponibles = new Set((m?.colores ?? []).map((c) => c.nombre))
    setF((prev) => ({
      ...prev,
      material: nombre,
      // Al cambiar de material se quitan los colores que ese material no tiene
      colores: prev.colores.filter((c) => disponibles.has(c)),
    }))
  }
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
      material: materialElegido?.nombre ?? f.material,
      // Si no llenaste ninguna casilla, se conserva la medida escrita antes (formato anterior)
      dimensiones: componerMedidas(f.medidas) || f.medidas.anterior || '',
      colores: materialElegido ? f.colores.filter((n) => colores.some((c) => c.nombre === n)) : f.colores,
      personalizable: f.personalizable,
      texto_etiqueta: f.texto_etiqueta,
      descuento_hasta: hayDescuento ? finDelDia(f.descuento_hasta) : null,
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
            <select value={materialElegido?.nombre ?? f.material} onChange={(e) => elegirMaterial(e.target.value)}>
              <option value="">Sin especificar</option>
              {materiales.map((m) => (
                <option key={m.nombre} value={m.nombre}>{m.nombre}</option>
              ))}
              {materialFueraDeLista && <option value={f.material}>{f.material} (no está en Ajustes)</option>}
            </select>
          </label>
          <label>
            Orden
            <input type="number" value={f.orden} onChange={poner('orden')} />
          </label>
        </div>

        <div>
          <span className="adm-etiqueta">Medidas (solo el número; "cm" se agrega solo)</span>
          <CasillasMedidas
            valor={f.medidas}
            cambiar={(m) => setF((prev) => ({ ...prev, medidas: { ...m, anterior: prev.medidas.anterior } }))}
            clase="casillas-medidas"
            idBase="adm-medida"
          />
          {componerMedidas(f.medidas) ? (
            <p className="adm-ayuda">Se verá así: <b>{componerMedidas(f.medidas)}</b></p>
          ) : f.medidas.anterior ? (
            <p className="adm-ayuda">Medida guardada antes: <b>{f.medidas.anterior}</b>. Llena las casillas para reemplazarla.</p>
          ) : null}
        </div>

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
        {hayDescuento && (
          <label className="adm-corto">
            Descuento válido hasta (opcional)
            <input type="date" value={f.descuento_hasta} onChange={poner("descuento_hasta")} />
            <span className="adm-ayuda">Vacío = no vence. Ese día a medianoche vuelve solo el precio normal.</span>
          </label>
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
          <legend>Colores disponibles{materialElegido ? ` en ${materialElegido.nombre}` : ''}</legend>
          {!f.material.trim() ? (
            <p className="adm-ayuda">Elige primero el material para ver sus colores.</p>
          ) : materialFueraDeLista ? (
            <p className="adm-ayuda">"{f.material}" no está en Ajustes &gt; Materiales. Agrégalo ahí con sus colores, o elige otro material.</p>
          ) : colores.length === 0 ? (
            <p className="adm-ayuda">{materialElegido.nombre} no tiene colores cargados. Agrégalos en Ajustes &gt; Materiales.</p>
          ) : (
            <>
              <div className="adm-checks">
                {colores.map((c) => (
                  <label key={c.nombre} className="adm-check">
                    <input
                      type="checkbox"
                      checked={f.colores.includes(c.nombre)}
                      onChange={() =>
                        setF((prev) => ({
                          ...prev,
                          colores: prev.colores.includes(c.nombre)
                            ? prev.colores.filter((x) => x !== c.nombre)
                            : [...prev.colores, c.nombre],
                        }))
                      }
                    />
                    <span className="adm-muestra" style={{ background: c.hex }} />
                    {c.nombre}
                  </label>
                ))}
              </div>
              <p className="adm-ayuda">
                {f.colores.length ? 'El cliente deberá elegir uno antes de pedir.' : 'Sin colores marcados, el cliente no elige color.'}
              </p>
            </>
          )}
          {materialElegido && f.colores.some((n) => !colores.find((c) => c.nombre === n)) && (
            <p className="adm-error">
              Estos colores ya no están en {materialElegido.nombre} y se quitarán al guardar:{' '}
              {f.colores.filter((n) => !colores.find((c) => c.nombre === n)).join(', ')}
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend>Personalización</legend>
          <label className="adm-check">
            <input type="checkbox" checked={f.personalizable} onChange={(e) => setF({ ...f, personalizable: e.target.checked })} />
            El cliente escribe un texto (por ejemplo, un nombre)
          </label>
          {f.personalizable && (
            <label>
              Qué se le pide al cliente
              <input value={f.texto_etiqueta} onChange={poner('texto_etiqueta')} placeholder="Nombre a grabar" maxLength={60} />
            </label>
          )}
        </fieldset>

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
