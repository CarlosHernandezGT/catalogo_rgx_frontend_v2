import { useEffect, useState } from 'react'
import { IcoCerrar, IcoIzq, IcoDer } from './Iconos.jsx'

// Galería de trabajos entregados. Se suben desde la pestaña "Trabajos" del panel.
export default function Trabajos({ trabajos }) {
  const [abierto, setAbierto] = useState(null) // índice

  useEffect(() => {
    if (abierto === null) return
    document.body.classList.add('sin-scroll')
    const tecla = (e) => {
      if (e.key === 'Escape') setAbierto(null)
      if (e.key === 'ArrowRight') setAbierto((i) => (i + 1) % trabajos.length)
      if (e.key === 'ArrowLeft') setAbierto((i) => (i - 1 + trabajos.length) % trabajos.length)
    }
    window.addEventListener('keydown', tecla)
    return () => {
      document.body.classList.remove('sin-scroll')
      window.removeEventListener('keydown', tecla)
    }
  }, [abierto, trabajos.length])

  if (!trabajos.length) return null
  const t = abierto !== null ? trabajos[abierto] : null

  return (
    <section className="seccion" aria-labelledby="trabajos-titulo">
      <h2 id="trabajos-titulo" className="titulo-seccion">Trabajos entregados</h2>
      <p className="seccion-sub">Piezas reales que hemos impreso para nuestros clientes.</p>
      <div className="trabajos">
        {trabajos.map((tr, i) => (
          <button key={tr.id} className="trabajo" onClick={() => setAbierto(i)} aria-label={`Ver ${tr.titulo}`}>
            <img src={tr.foto} alt={tr.titulo} loading="lazy" decoding="async" width="800" height="800" />
            <span className="trabajo-titulo">{tr.titulo}</span>
          </button>
        ))}
      </div>

      {t && (
        <div className="visor" onMouseDown={(e) => e.target === e.currentTarget && setAbierto(null)} role="dialog" aria-modal="true" aria-label={t.titulo}>
          <button className="modal-cerrar" onClick={() => setAbierto(null)} aria-label="Cerrar"><IcoCerrar /></button>
          <figure>
            <img src={t.foto} alt={t.titulo} />
            <figcaption>
              <b>{t.titulo}</b>
              {t.descripcion && <span>{t.descripcion}</span>}
            </figcaption>
          </figure>
          {trabajos.length > 1 && (
            <>
              <button className="flecha izq" onClick={() => setAbierto((abierto - 1 + trabajos.length) % trabajos.length)} aria-label="Anterior"><IcoIzq /></button>
              <button className="flecha der" onClick={() => setAbierto((abierto + 1) % trabajos.length)} aria-label="Siguiente"><IcoDer /></button>
            </>
          )}
        </div>
      )}
    </section>
  )
}
