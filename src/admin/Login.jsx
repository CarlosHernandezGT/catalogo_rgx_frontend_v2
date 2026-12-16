import { useState } from 'react'
import { api, guardarToken } from './api.js'

export default function Login({ alEntrar }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const { token } = await api('/login', { metodo: 'POST', cuerpo: { usuario, clave }, auth: false })
      guardarToken(token)
      alEntrar()
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="adm-login" onSubmit={enviar}>
      <img src="/logo.webp" alt="" width="90" height="90" style={{ margin: '0 auto' }} />
      <h1>Panel de administración</h1>
      <label>
        Usuario
        <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <p className="adm-error">{error}</p>}
      <button className="adm-btn primario" disabled={enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
      <a href="#/" className="adm-link">← Volver al catálogo</a>
    </form>
  )
}
