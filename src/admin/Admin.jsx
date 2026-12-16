import { useCallback, useEffect, useRef, useState } from 'react'
import './admin.css'
import { api, borrarToken, leerToken } from './api.js'
import Login from './Login.jsx'
import Productos from './Productos.jsx'
import Categorias from './Categorias.jsx'

export default function Admin() {
  const [sesion, setSesion] = useState(Boolean(leerToken()))
  const [pestana, setPestana] = useState('productos')
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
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
      const [p, c] = await Promise.all([api('/productos'), api('/categorias')])
      setProductos(p)
      setCategorias(c)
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

      <div className="adm-tabs">
        <button className={pestana === 'productos' ? 'activa' : ''} onClick={() => setPestana('productos')}>
          Productos ({productos.length})
        </button>
        <button className={pestana === 'categorias' ? 'activa' : ''} onClick={() => setPestana('categorias')}>
          Categorías ({categorias.length})
        </button>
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
            recargar={recargar}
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
