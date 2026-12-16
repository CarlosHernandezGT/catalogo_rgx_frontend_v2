import { useEffect, useRef, useState } from 'react'
import { IcoIzq, IcoDer } from './components/Iconos.jsx'

// Galería del detalle: flechas, miniaturas, deslizar con el dedo y teclado (← →)
export default function Galeria({ fotos, nombre }) {
  const lista = fotos?.length ? fotos : []
  const [i, setI] = useState(0)
  const toque = useRef(null)
  const varias = lista.length > 1

  const ir = (n) => setI((n + lista.length) % lista.length)

  useEffect(() => {
    if (!varias) return
    const tecla = (e) => {
      if (e.key === 'ArrowLeft') setI((v) => (v - 1 + lista.length) % lista.length)
      if (e.key === 'ArrowRight') setI((v) => (v + 1) % lista.length)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [varias, lista.length])

  if (!lista.length) return <div className="galeria"><div className="sin-foto">Sin foto</div></div>

  return (
    <div className="galeria">
      <div
        className="galeria-principal"
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (toque.current === null || !varias) return
          const dx = e.changedTouches[0].clientX - toque.current
          if (Math.abs(dx) > 40) ir(i + (dx < 0 ? 1 : -1))
          toque.current = null
        }}
      >
        <img key={lista[i]} src={lista[i]} alt={`${nombre} - foto ${i + 1} de ${lista.length}`} width="800" height="800" />
        {varias && (
          <>
            <button className="flecha izq" onClick={() => ir(i - 1)} aria-label="Foto anterior"><IcoIzq /></button>
            <button className="flecha der" onClick={() => ir(i + 1)} aria-label="Foto siguiente"><IcoDer /></button>
            <span className="galeria-contador">{i + 1} / {lista.length}</span>
          </>
        )}
      </div>
      {varias && (
        <div className="miniaturas">
          {lista.map((src, n) => (
            <button
              key={src + n}
              className={n === i ? 'miniatura activa' : 'miniatura'}
              onClick={() => setI(n)}
              aria-label={`Ver foto ${n + 1}`}
              aria-current={n === i}
            >
              <img src={src} alt="" loading="lazy" width="120" height="120" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
