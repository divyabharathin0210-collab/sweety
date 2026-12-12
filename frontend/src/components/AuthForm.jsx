import { useState } from 'react'

export default function AuthForm({ onAuth }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onAuth({ mode, name, email, password })
    } catch (err) {
      setError(err.message || 'Login failed - check email/password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ width: '100vw', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: '440px', textAlign: 'center' }}>
        <h1 style={{ color: '#0B4A5A', fontSize: '48px', margin: 0 }}>Sweety 🐝</h1>
        <p>Track your sugar, live sweeter.</p>
        <div className="card" style={{ textAlign: 'left' }}>
          <h2 style={{ color: '#0B4A5A' }}>{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <label>Name<input value={name} onChange={e => setName(e.target.value)} placeholder="Divya" required /></label>
            )}
            <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
            <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required /></label>
            {error && <p className="error">{error}</p>}
            <button disabled={busy} style={{ width: '100%', background: '#1A9AB0', border: 'none', color: 'white' }}>
              {busy ? 'Please wait...' : (mode === 'login' ? 'Log in' : 'Sign up')}
            </button>
          </form>
          <p style={{ textAlign: 'center' }}>
            <button type="button" className="link" style={{ color: '#1A9AB0' }} onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
            </button>
          </p>
        </div>
      </div>
    </main>
  )
}