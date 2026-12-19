import { useEffect, useState } from 'react'

// Pantalla grande mientras el servidor de Render despierta (primera visita después de un rato).
// Las letras se "imprimen" capa por capa de abajo hacia arriba, con la boquilla moviéndose.
export default function PantallaImprimiendo({ intentoAuto = 0 }) {
  const [segundos, setSegundos] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSegundos((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const texto = segundos < 12
    ? 'Espera un momento'
    : segundos < 35
      ? 'Espera un momento, estamos calentando la impresora…'
      : 'Ya casi… la primera visita del día puede tardar hasta un minuto'

  return (
    <div className="imprimiendo" role="status" aria-live="polite" aria-label="Cargando el catálogo">
      <div className="imprimiendo-pieza" aria-hidden="true">
        <span className="imprimiendo-texto contorno">IMPRIMIENDO CATÁLOGO 3D...</span>
        <span className="imprimiendo-texto relleno">IMPRIMIENDO CATÁLOGO 3D...</span>
        <span className="imprimiendo-boquilla"><i /></span>
      </div>
      <div className="imprimiendo-cama" aria-hidden="true" />
      <p className="imprimiendo-sub">{texto}</p>
      {intentoAuto > 0 && <p className="imprimiendo-nota">Reintentando conexión ({intentoAuto})…</p>}
    </div>
  )
}
