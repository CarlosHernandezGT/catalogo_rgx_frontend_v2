import { useEffect, useRef, useState } from 'react'
import { api, subirFotos } from './api.js'

const MAX = 12

// Fotos del producto: subir (clic, arrastrar o cámara del celular), ordenar, elegir principal y quitar.
// También acepta rutas manuales (/fotos/... o https://...) para las fotos que ya tienes en public/fotos.
export default function GestorFotos({ fotos, cambiar, alSubiendo, manejarError }) {
  const [config, setConfig] = useState(null) // { subidaFotos, limiteMB }
  const [subiendo, setSubiendo] = useState(0)
  const [error, setError] = useState('')
  const [encima, setEncima] = useState(false)
  const [ruta, setRuta] = useState('')
  const input = useRef(null)
  const fotosRef = useRef(fotos)
  fotosRef.current = fotos

  useEffect(() => {
    api('/config')
      .then(setConfig)
      .catch((err) => {
        if (!manejarError?.(err)) setConfig({ subidaFotos: false, limiteMB: 10 })
      })
  }, [manejarError])

  useEffect(() => {
    alSubiendo?.(subiendo > 0)
  }, [subiendo, alSubiendo])

  async function subir(lista) {
    setError('')
    const imagenes = [...lista].filter((a) => a.type.startsWith('image/'))
    if (!imagenes.length) return setError('Elige archivos de imagen (JPG, PNG o WebP).')

    const espacio = MAX - fotosRef.current.length
    if (espacio <= 0) return setError(`Máximo ${MAX} fotos por producto.`)
    const aSubir = imagenes.slice(0, espacio)
    const limite = (config?.limiteMB ?? 10) * 1024 * 1024
    const grandes = aSubir.filter((a) => a.size > limite)
    if (grandes.length) return setError(`"${grandes[0].name}" pesa más de ${config?.limiteMB ?? 10} MB.`)

    setSubiendo(aSubir.length)
    try {
      const urls = await subirFotos(aSubir)
      cambiar([...fotosRef.current, ...urls])
      if (imagenes.length > espacio) setError(`Solo se agregaron ${espacio}: el máximo es ${MAX} fotos.`)
    } catch (err) {
      if (!manejarError?.(err)) setError(err.message)
    } finally {
      setSubiendo(0)
      if (input.current) input.current.value = ''
    }
  }

  function mover(i, delta) {
    const j = i + delta
    if (j < 0 || j >= fotos.length) return
    const nuevas = [...fotos]
    ;[nuevas[i], nuevas[j]] = [nuevas[j], nuevas[i]]
    cambiar(nuevas)
  }

  function hacerPrincipal(i) {
    cambiar([fotos[i], ...fotos.filter((_, n) => n !== i)])
  }

  function agregarRuta(e) {
    e.preventDefault()
    const r = ruta.trim()
    if (!r) return
    if (!(r.startsWith('/') || r.startsWith('https://'))) return setError('La ruta debe empezar con /fotos/ o https://')
    if (fotos.includes(r)) return setError('Esa foto ya está en la lista.')
    if (fotos.length >= MAX) return setError(`Máximo ${MAX} fotos por producto.`)
    setError('')
    cambiar([...fotos, r])
    setRuta('')
  }

  const activa = config?.subidaFotos

  return (
    <fieldset className="adm-fotos">
      <legend>Fotos ({fotos.length}/{MAX})</legend>

      {fotos.length > 0 && (
        <ol className="adm-fotos-lista">
          {fotos.map((src, i) => (
            <li key={src} className={i === 0 ? 'principal' : ''}>
              <img src={src} alt={`Foto ${i + 1}`} onError={(e) => e.currentTarget.parentElement.classList.add('rota')} />
              {i === 0 && <span className="adm-fotos-tag">Principal</span>}
              <span className="adm-fotos-rota">No se encuentra</span>
              <div className="adm-fotos-acciones">
                <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Mover a la izquierda" title="Mover antes">‹</button>
                {i !== 0 && (
                  <button type="button" onClick={() => hacerPrincipal(i)} aria-label="Hacer principal" title="Hacer principal">★</button>
                )}
                <button type="button" onClick={() => mover(i, 1)} disabled={i === fotos.length - 1} aria-label="Mover a la derecha" title="Mover después">›</button>
                <button type="button" className="quitar" onClick={() => cambiar(fotos.filter((_, n) => n !== i))} aria-label="Quitar foto" title="Quitar">✕</button>
              </div>
            </li>
          ))}
          {Array.from({ length: subiendo }, (_, n) => (
            <li key={`subiendo-${n}`} className="cargando" aria-label="Subiendo foto" />
          ))}
        </ol>
      )}

      {activa ? (
        <div
          className={encima ? 'adm-zona encima' : 'adm-zona'}
          onDragOver={(e) => { e.preventDefault(); setEncima(true) }}
          onDragLeave={() => setEncima(false)}
          onDrop={(e) => { e.preventDefault(); setEncima(false); subir(e.dataTransfer.files) }}
          onClick={() => !subiendo && input.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        >
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(e) => subir(e.target.files)}
          />
          {subiendo ? (
            <p><b>Subiendo {subiendo} foto{subiendo === 1 ? '' : 's'}…</b> se optimizan a WebP 800×800.</p>
          ) : (
            <p>
              <b>Arrastra fotos aquí o toca para elegir</b>
              <span>JPG, PNG o WebP · hasta {config.limiteMB} MB c/u · se recortan cuadradas</span>
            </p>
          )}
        </div>
      ) : config ? (
        <p className="adm-ayuda">
          La subida de fotos no está activa: agrega <code>SUPABASE_URL</code> y <code>SUPABASE_SERVICE_KEY</code> al backend (mira el README). Mientras tanto puedes usar rutas.
        </p>
      ) : (
        <p className="adm-ayuda">Revisando subida de fotos…</p>
      )}

      <details className="adm-ruta" open={!activa && config !== null}>
        <summary>Agregar por ruta o enlace</summary>
        <div className="adm-ruta-fila">
          <input
            value={ruta}
            onChange={(e) => setRuta(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && agregarRuta(e)}
            placeholder="/fotos/arbol.webp o https://..."
          />
          <button type="button" className="adm-btn" onClick={agregarRuta}>Agregar</button>
        </div>
      </details>

      {error && <p className="adm-error">{error}</p>}
    </fieldset>
  )
}
