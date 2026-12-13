import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin from './admin/Admin.jsx'

// Rutas con hash (#/admin) para que funcione en un Static Site sin configuración extra
function Raiz() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const cambiar = () => setHash(window.location.hash)
    window.addEventListener('hashchange', cambiar)
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])

  return hash.startsWith('#/admin') ? <Admin /> : <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Raiz />
  </StrictMode>
)
