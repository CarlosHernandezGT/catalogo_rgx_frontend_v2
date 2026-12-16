import { useCallback, useEffect, useRef, useState } from 'react'
import './admin.css'
import { api, borrarToken, leerToken } from './api.js'
import Login from './Login.jsx'
import Productos from './Productos.jsx'
import Categorias from './Categorias.jsx'
import Pedidos from './Pedidos.jsx'
import TrabajosAdmin from './TrabajosAdmin.jsx'
import Estadisticas from './Estadisticas.jsx'
import Calculadora from './Calculadora.jsx'
import Ajustes from './Ajustes.jsx'
import Finanzas from './Finanzas.jsx'

const PESTANAS = [
  ['productos', 'Productos'],
  ['pedidos', 'Pedidos'],
  ['finanzas', 'Finanzas'],
  ['trabajos', 'Trabajos'],
  ['estadisticas', 'Estadísticas'],
  ['calculadora', 'Calculadora'],
  ['ajustes', 'Ajustes'],
  ['categorias', 'Categorías'],
]

export default function Admin() {
  const [sesion, setSesion] = useState(Boolean(leerToken()))
  const [pestana, setPestana] = useState('productos')
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [ajustes, setAjustes] = useState({})
  const [nuevos, setNuevos] = useState(0) // pedidos del formulario web sin revisar
  const [estado, setEstado] = useState('cargando')
  const [aviso, setAviso] = useState(null)
  const temporizador = useRef(null)

  const avisar = useCallback((texto, esError = false) => {
    setAviso({ texto, esError })
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setAviso(null), 3500)
  }, [])

  const salir = useCallback(() => {
    borrarToken()
    setSesion(false)
  }, [])

  // Devuelve true si el error era de sesión vencida (ya se manejó)
  const manejarError = useCallback(
    (err) => {
      if (err.estado === 401) {
        salir()
        return true
      }
      return false
    },
    [salir]
  )

  const recargar = useCallback(async () => {
    try {
      const [p, c, a, ped] = await Promise.all([
        api('/productos'),
        api('/categorias'),
        api('/ajustes').catch(() => ({})),
        api('/pedidos').catch(() => []),
      ])
      setProductos(p)
      setCategorias(c)
      setAjustes(a)
      setNuevos(ped.filter((x) => x.estado === 'nuevo').length)
      setEstado('listo')
    } catch (err) {
      if (!manejarError(err)) {
        setEstado('error')
        avisar(err.message, true)
      }
    }
  }, [manejarError, avisar])

  useEffect(() => {
    if (sesion) recargar()
  }, [sesion, recargar])

  if (!sesion) {
    return (
      <div className="adm">
        <Login alEntrar={() => { setEstado('cargando'); setSesion(true) }} />
      </div>
    )
  }

  return (
    <div className="adm">
      <header className="adm-cabecera">
        <div className="adm-marca">
          <img src="/logo.webp" alt="" width="52" height="52" />
          <h1>Administración</h1>
        </div>
        <nav>
          <a href="#/" className="adm-btn">Ver catálogo</a>
          <button className="adm-btn" onClick={salir}>Salir</button>
        </nav>
      </header>

      <div className="adm-tabs" role="tablist">
        {PESTANAS.map(([clave, nombre]) => (
          <button
            key={clave}
            role="tab"
            aria-selected={pestana === clave}
            className={pestana === clave ? 'activa' : ''}
            onClick={() => setPestana(clave)}
          >
            {nombre}
            {clave === 'productos' && ` (${productos.length})`}
            {clave === 'categorias' && ` (${categorias.length})`}
            {clave === 'pedidos' && nuevos > 0 && <span className="adm-tab-badge">{nuevos}</span>}
          </button>
        ))}
      </div>

      <main className="adm-panel">
        {estado === 'cargando' && <p className="adm-vacio">Cargando…</p>}
        {estado === 'error' && (
          <p className="adm-vacio">
            No se pudieron cargar los datos. <button className="adm-btn" onClick={recargar}>Reintentar</button>
          </p>
        )}
        {estado === 'listo' && pestana === 'productos' && (
          <Productos
            productos={productos}
            categorias={categorias}
            materiales={ajustes.materiales ?? []}
            recargar={recargar}
            avisar={avisar}
            manejarError={manejarError}
          />
        )}
        {estado === 'listo' && pestana === 'pedidos' && (
          <Pedidos
            avisar={avisar}
            manejarError={manejarError}
            alCambiarNuevos={setNuevos}
            productos={productos}
            motivos={ajustes.motivos_precio ?? ['Familia', 'Amigo', 'Otro']}
          />
        )}
        {estado === 'listo' && pestana === 'finanzas' && (
          <Finanzas
            productos={productos}
            ajustes={ajustes}
            alGuardarAjuste={(clave, v) => setAjustes((a) => ({ ...a, [clave]: v }))}
            avisar={avisar}
            manejarError={manejarError}
          />
        )}
        {estado === 'listo' && pestana === 'trabajos' && <TrabajosAdmin avisar={avisar} manejarError={manejarError} />}
        {estado === 'listo' && pestana === 'estadisticas' && <Estadisticas manejarError={manejarError} />}
        {estado === 'listo' && pestana === 'calculadora' && (
          <Calculadora
            parametros={ajustes.calculadora}
            alGuardar={(v) => setAjustes((a) => ({ ...a, calculadora: v }))}
            avisar={avisar}
            manejarError={manejarError}
          />
        )}
        {estado === 'listo' && pestana === 'ajustes' && (
          <Ajustes
            ajustes={ajustes}
            alGuardar={(clave, v) => setAjustes((a) => ({ ...a, [clave]: v }))}
            avisar={avisar}
            manejarError={manejarError}
          />
        )}
        {estado === 'listo' && pestana === 'categorias' && (
          <Categorias categorias={categorias} recargar={recargar} avisar={avisar} manejarError={manejarError} />
        )}
      </main>

      {aviso && <div className={aviso.esError ? 'adm-aviso error' : 'adm-aviso'}>{aviso.texto}</div>}
    </div>
  )
}
