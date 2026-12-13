import { useState } from 'react'

export default function Galeria({ fotos, nombre }) {
  const [i, setI] = useState(0)
  const lista = fotos?.length ? fotos : []
  const varias = lista.length > 1

  const anterior = () => setI((i - 1 + lista.length) % lista.length)
  const siguiente = () => setI((i + 1) % lista.length)

  return (
    <div className="galeria">
      {lista.length > 0 && (
        <img src={lista[i]} alt={`${nombre} - foto ${i + 1}`} loading="lazy" />
      )}
      {varias && (
        <>
          <button className="flecha izq" onClick={anterior} aria-label="Foto anterior">‹</button>
          <button className="flecha der" onClick={siguiente} aria-label="Foto siguiente">›</button>
          <div className="puntos">
            {lista.map((_, n) => (
              <button
                key={n}
                className={n === i ? 'punto activo' : 'punto'}
                onClick={() => setI(n)}
                aria-label={`Ver foto ${n + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
