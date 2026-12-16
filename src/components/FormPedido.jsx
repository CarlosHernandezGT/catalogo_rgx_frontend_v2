import { useEffect, useMemo, useRef, useState } from 'react'
import { API_URL, NEGOCIO } from '../config.js'
import { linkWhatsApp, MENSAJE_PERSONALIZADO } from '../lib/formato.js'
import { componerMedidas, MEDIDAS_VACIAS } from '../lib/medidas.js'
import CasillasMedidas from './CasillasMedidas.jsx'
import { registrar, tomarOrigenPedido } from '../lib/estadisticas.js'
import { verPrellenado, limpiarPrellenado } from '../lib/pedido.js'
import { IcoCerrar, IcoWhatsApp, IcoCheck } from './Iconos.jsx'

const MAX_FOTOS = 3
const MAX_MB = 8

// Solicitud de pieza personalizada: llega a la pestaña "Pedidos" del panel.
export default function FormPedido({ alCerrar }) {
  const [f, setF] = useState(() => {
    const p = verPrellenado()
    return { nombre: '', contacto: '', descripcion: p?.descripcion ?? '', cantidad: '', enlace_modelo: p?.enlace ?? '', sitio_web: '' }
  })
  const [medidas, setMedidas] = useState(MEDIDAS_VACIAS)
  const [fotos, setFotos] = useState([]) // File[]
  const [estado, setEstado] = useState('editando') // editando | enviando | enviado
  const [error, setError] = useState('')
  const panel = useRef(null)

  // Vista previa de las fotos elegidas (se liberan al cambiar la lista o cerrar)
  const vistas = useMemo(() => fotos.map((a) => URL.createObjectURL(a)), [fotos])
  useEffect(() => () => vistas.forEach((u) => URL.revokeObjectURL(u)), [vistas])

  useEffect(() => limpiarPrellenado(), [])

  useEffect(() => {
    const desde = tomarOrigenPedido()
    if (desde) registrar('pedido_abrir', 0, desde)
  }, [])

  useEffect(() => {
    const titulo = document.title
    document.title = `Pedido personalizado | ${NEGOCIO}`
    document.body.classList.add('sin-scroll')
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    panel.current?.focus({ preventScroll: true })
    return () => {
      document.title = titulo
      document.body.classList.remove('sin-scroll')
      window.removeEventListener('keydown', tecla)
    }
  }, [alCerrar])

  const poner = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function elegirFotos(lista) {
    setError('')
    const nuevas = [...lista].filter((a) => a.type.startsWith('image/'))
    const grande = nuevas.find((a) => a.size > MAX_MB * 1024 * 1024)
    if (grande) return setError(`"${grande.name}" pesa más de ${MAX_MB} MB.`)
    const todas = [...fotos, ...nuevas].slice(0, MAX_FOTOS)
    if (fotos.length + nuevas.length > MAX_FOTOS) setError(`Puedes adjuntar hasta ${MAX_FOTOS} fotos.`)
    setFotos(todas)
  }

  async function enviar(e) {
    e.preventDefault()
    setError('')
    if (f.contacto.replace(/\D/g, '').length < 8) return setError('Escribe un número de WhatsApp válido (8 dígitos).')
    const enlace = f.enlace_modelo.trim()
    if (enlace && !/^https:\/\/\S+$/.test(enlace)) return setError('Pega el enlace completo del modelo (empieza con https://).')
    if (f.descripcion.trim().length < (enlace ? 2 : 10)) return setError('Cuéntanos un poco más de lo que necesitas.')

    const datos = new FormData()
    Object.entries(f).forEach(([k, v]) => datos.append(k, v))
    datos.append('medidas', componerMedidas(medidas))
    fotos.forEach((a) => datos.append('fotos', a))

    setEstado('enviando')
    try {
      const r = await fetch(`${API_URL}/api/pedidos`, { method: 'POST', body: datos })
      const json = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(json.error || 'No se pudo enviar')
      setEstado('enviado')
      registrar('pedido_enviar')
    } catch (err) {
      setEstado('editando')
      setError(
        err.message === 'Failed to fetch'
          ? 'No pudimos conectar con el servidor. Intenta de nuevo en unos segundos o escríbenos por WhatsApp.'
          : err.message
      )
    }
  }

  // Mensaje de respaldo por WhatsApp con lo que ya escribió
  const textoWa = [
    MENSAJE_PERSONALIZADO,
    f.descripcion && `\n${f.descripcion}`,
    f.enlace_modelo && `Modelo: ${f.enlace_modelo}`,
    componerMedidas(medidas) && `Medidas: ${componerMedidas(medidas)}`,
    f.cantidad && `Cantidad: ${f.cantidad}`,
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className="modal-detalle modal-form" role="dialog" aria-modal="true" aria-labelledby="pedido-titulo" tabIndex={-1} ref={panel}>
        <button className="modal-cerrar" onClick={alCerrar} aria-label="Cerrar">
          <IcoCerrar />
        </button>

        {estado === 'enviado' ? (
          <div className="pedido-listo">
            <span className="pedido-listo-icono"><IcoCheck width={34} height={34} /></span>
            <h2>¡Recibimos tu solicitud!</h2>
            <p>Te escribiremos al {f.contacto} con la cotización. Si es urgente, mándanos un mensaje por WhatsApp.</p>
            <div className="vacio-botones">
              <a className="btn btn-wa" href={linkWhatsApp(textoWa)} target="_blank" rel="noreferrer" onClick={() => registrar('wa_general', 0, 'después de enviar el pedido')}>
                <IcoWhatsApp /> Escribir por WhatsApp
              </a>
              <button className="btn btn-contorno" onClick={alCerrar}>Volver al catálogo</button>
            </div>
          </div>
        ) : (
          <form className="form-pedido" onSubmit={enviar}>
            <h2 id="pedido-titulo">Pedido personalizado</h2>
            <p className="suave">Cuéntanos tu idea y te enviamos una cotización. Si tienes una foto o boceto, adjúntalo.</p>

            <div className="form-fila">
              <label>
                <span>Tu nombre</span>
                <input className="campo" value={f.nombre} onChange={poner('nombre')} required maxLength={80} autoComplete="name" />
              </label>
              <label>
                <span>WhatsApp</span>
                <input
                  className="campo"
                  value={f.contacto}
                  onChange={poner('contacto')}
                  required
                  maxLength={30}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="5555 5555"
                />
              </label>
            </div>

            <label>
              <span>¿Qué necesitas?</span>
              <textarea
                className="campo"
                rows={4}
                value={f.descripcion}
                onChange={poner('descripcion')}
                required
                maxLength={2000}
                placeholder="Ej. 20 llaveros con el logo de mi negocio, color negro con letras blancas"
              />
            </label>

            <label>
              <span>Enlace del modelo (opcional)</span>
              <input
                className="campo"
                type="url"
                inputMode="url"
                value={f.enlace_modelo}
                onChange={poner('enlace_modelo')}
                maxLength={300}
                placeholder="https://makerworld.com/es/models/…"
              />
              <span className="opcion-ayuda">¿Lo viste en MakerWorld, Printables u otro sitio? Pega aquí la dirección de la página.</span>
            </label>

            <div>
              <span className="form-etiqueta">Medidas aproximadas (opcional)</span>
              <CasillasMedidas valor={medidas} cambiar={setMedidas} idBase="pedido-medida" />
            </div>

            <label className="form-corto">
              <span>Cantidad (opcional)</span>
              <input className="campo" type="number" min="1" max="10000" value={f.cantidad} onChange={poner('cantidad')} />
            </label>

            <div>
              <span className="form-etiqueta">Fotos o referencias (opcional, hasta {MAX_FOTOS})</span>
              <div className="form-fotos">
                {fotos.map((a, i) => (
                  <figure key={a.name + i}>
                    <img src={vistas[i]} alt="" />
                    <button type="button" onClick={() => setFotos(fotos.filter((_, n) => n !== i))} aria-label={`Quitar ${a.name}`}>
                      <IcoCerrar width={14} height={14} />
                    </button>
                  </figure>
                ))}
                {fotos.length < MAX_FOTOS && (
                  <label className="form-fotos-agregar">
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { elegirFotos(e.target.files); e.target.value = '' }} />
                    + Agregar
                  </label>
                )}
              </div>
            </div>

            {/* Campo trampa para robots: las personas no lo ven */}
            <input className="trampa" tabIndex={-1} autoComplete="off" value={f.sitio_web} onChange={poner('sitio_web')} aria-hidden />

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="btn btn-primario btn-grande" disabled={estado === 'enviando'}>
              {estado === 'enviando' ? 'Enviando…' : 'Enviar solicitud'}
            </button>
            <a
              className="btn-texto centro"
              href={linkWhatsApp(textoWa)}
              target="_blank"
              rel="noreferrer"
              onClick={() => registrar('wa_general', 0, 'formulario de pedido')}
            >
              Prefiero escribir por WhatsApp
            </a>
          </form>
        )}
      </div>
    </div>
  )
}
