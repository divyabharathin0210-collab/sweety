export default function Dashboard({ user, onLogout }) {
  return (
    <main style={{ padding: '40px', textAlign: 'center' }}>
      <h1>Welcome, {user?.name || user?.email} 🎉</h1>
      <p>You are logged in! Sweety is working!</p>
      <button onClick={onLogout} style={{ background: '#1A9AB0', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer' }}>
        Log out
      </button>
    </main>
  )
}