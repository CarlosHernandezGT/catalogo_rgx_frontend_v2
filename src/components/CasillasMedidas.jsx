import { CAMPOS_MEDIDA, limpiarNumero } from '../lib/medidas.js'

// Tres casillas (ancho, alto, grueso) que solo aceptan números; "cm" se agrega solo.
// Se usa en el formulario de pedido del catálogo y en el panel.
export default function CasillasMedidas({ valor, cambiar, clase = 'casillas-medidas', idBase = 'medida' }) {
  return (
    <div className={clase}>
      {CAMPOS_MEDIDA.map(({ clave, etiqueta }) => (
        <label key={clave} htmlFor={`${idBase}-${clave}`}>
          <span>{etiqueta}</span>
          <span className="casilla-con-unidad">
            <input
              id={`${idBase}-${clave}`}
              inputMode="decimal"
              placeholder="0"
              value={valor[clave] ?? ''}
              onChange={(e) => cambiar({ ...valor, [clave]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 7) })}
              onBlur={(e) => cambiar({ ...valor, [clave]: limpiarNumero(e.target.value) })}
            />
            <span className="unidad">cm</span>
          </span>
        </label>
      ))}
    </div>
  )
}
