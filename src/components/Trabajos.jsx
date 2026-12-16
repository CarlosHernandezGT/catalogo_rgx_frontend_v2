import { useEffect, useMemo, useState } from 'react'
import { IcoCerrar, IcoIzq, IcoDer } from './Iconos.jsx'

const fotosDe = (t) => (t.fotos?.length ? t.fotos : t.foto ? [t.foto] : [])

// Galería de trabajos entregados (hasta 3 fotos por trabajo). Se suben desde la pestaña "Trabajos" del panel.
// El visor recorre todas las fotos seguidas: las de un trabajo y luego las del siguiente.
export default function Trabajos({ trabajos }) {
  const lista = useMemo(() => trabajos.filter((t) => fotosDe(t).length), [trabajos])
  // Todas las fotos en orden: { t: índice del trabajo, f: índice de la foto }
  const todas = useMemo(() => lista.flatMap((t, ti) => fotosDe(t).map((_, fi) => ({ t: ti, f: fi }))), [lista])
  const [abierto, setAbierto] = useState(null) // índice en "todas"

  const mover = (paso) => setAbierto((i) => (i + paso + todas.length) % todas.length)

  useEffect(() => {
    if (abierto === null) return
    document.body.classList.add('sin-scroll')
    const tecla = (e) => {
      if (e.key === 'Escape') setAbierto(null)
      if (e.key === 'ArrowRight') mover(1)
      if (e.key === 'ArrowLeft') mover(-1)
    }
    window.addEventListener('keydown', tecla)
    return () => {
      document.body.classList.remove('sin-scroll')
      window.removeEventListener('keydown', tecla)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, todas.length])

  if (!lista.length) return null
  const actual = abierto !== null ? todas[abierto] : null
  const t = actual ? lista[actual.t] : null
  const fotosT = t ? fotosDe(t) : []
  const abrir = (ti, fi = 0) => setAbierto(todas.findIndex((x) => x.t === ti && x.f === fi))

  return (
    <section className="seccion" aria-labelledby="trabajos-titulo">
      <h2 id="trabajos-titulo" className="titulo-seccion">Trabajos entregados</h2>
      <p className="seccion-sub">Piezas reales que hemos impreso para nuestros clientes.</p>
      <div className="trabajos">
        {lista.map((tr, i) => {
          const n = fotosDe(tr).length
          return (
            <button key={tr.id} className="trabajo" onClick={() => abrir(i)} aria-label={`Ver ${tr.titulo}${n > 1 ? ` (${n} fotos)` : ''}`}>
              <img src={fotosDe(tr)[0]} alt={tr.titulo} loading="lazy" decoding="async" width="800" height="800" />
              {n > 1 && <span className="trabajo-cuenta">{n} fotos</span>}
              <span className="trabajo-titulo">{tr.titulo}</span>
            </button>
          )
        })}
      </div>

      {t && (
        <div className="visor" onMouseDown={(e) => e.target === e.currentTarget && setAbierto(null)} role="dialog" aria-modal="true" aria-label={t.titulo}>
          <button className="modal-cerrar" onClick={() => setAbierto(null)} aria-label="Cerrar"><IcoCerrar /></button>
          <figure>
            <img src={fotosT[actual.f]} alt={`${t.titulo}${fotosT.length > 1 ? ` · foto ${actual.f + 1} de ${fotosT.length}` : ''}`} />
            {fotosT.length > 1 && (
              <div className="visor-miniaturas">
                {fotosT.map((f, i) => (
                  <button
                    key={f}
                    className={i === actual.f ? 'activa' : ''}
                    onClick={() => abrir(actual.t, i)}
                    aria-label={`Foto ${i + 1} de ${fotosT.length}`}
                    aria-current={i === actual.f}
                  >
                    <img src={f} alt="" />
                  </button>
                ))}
              </div>
            )}
            <figcaption>
              <b>{t.titulo}</b>
              {t.descripcion && <span>{t.descripcion}</span>}
            </figcaption>
          </figure>
          {todas.length > 1 && (
            <>
              <button className="flecha izq" onClick={() => mover(-1)} aria-label="Anterior"><IcoIzq /></button>
              <button className="flecha der" onClick={() => mover(1)} aria-label="Siguiente"><IcoDer /></button>
            </>
          )}
        </div>
      )}
    </section>
  )
}
