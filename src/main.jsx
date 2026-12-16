import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { useRuta } from './hooks/useRuta.js'

// El panel se descarga solo cuando alguien entra a #/admin: el visitante no carga ese código
const Admin = lazy(() => import('./admin/Admin.jsx'))

function Raiz() {
  const hash = useRuta()
  if (hash.startsWith('#/admin')) {
    return (
      <Suspense fallback={<p className="mensaje-centro">Cargando panel…</p>}>
        <Admin />
      </Suspense>
    )
  }
  return <App hash={hash} />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Raiz />
  </StrictMode>
)

// App instalable (PWA): solo en producción, para no interferir mientras desarrollas
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
