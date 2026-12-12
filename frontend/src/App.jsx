import { useState, useEffect } from 'react'

const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']
const LOGIN_BG = 'https://img.magnific.com/free-photo/frame-medical-equipment-desk_23-2148519742.jpg?semt=ais_hybrid&w=740&q=80'

function getStatus(v, slot) {
  if (slot.includes('fasting')) {
    if (v <= 99) return { label: 'Normal', color: '#27ae60' }
    if (v <= 125) return { label: 'Slightly High', color: '#f39c12' }
    return { label: 'High', color: '#e74c3c' }
  }
  if (v <= 140) return { label: 'Normal', color: '#27ae60' }
  if (v <= 180) return { label: 'Slightly High', color: '#f39c12' }
  return { label: 'High', color: '#e74c3c' }
}

function keyFor(email) { return `sweety_readings_${String(email || '').toLowerCase().trim()}` }
function loadFor(email) {
  try { const s = localStorage.getItem(keyFor(email)); if (s) return JSON.parse(s) } catch {}
  return []
}

function FloatingSweety({ size = 52, color = "#0a5ca0" }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 0, lineHeight: 1, position: 'relative' }}>
      {['S', 'w', 'e', 'e', 't', 'y'].map((ch, i) => (
        <span key={i} className="float-letter" style={{ fontFamily: "'Baloo 2', 'Arial Rounded MT Bold', sans-serif", fontSize: size, fontWeight: 800, color: color, WebkitTextStroke: '0px', textShadow: '0 2px 6px rgba(0,0,0,0.12)', display: 'inline-block', animationDelay: `${i * 0.12}s`, transform: `translateY(${i % 2 === 0 ? 0 : -3}px)` }}>{ch}</span>
      ))}
      <span style={{ fontSize: size * 0.6, marginLeft: 4, transform: 'translateY(-2px)', display: 'inline-block' }} className="float-letter">🐝</span>
    </div>
  )
}

function App() {
  // FIXED: user from sessionStorage, NOT localStorage. Fresh open = null = Login page
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem('user') || 'null') } catch { return null } })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isReg, setIsReg] = useState(true)
  const [msg, setMsg] = useState('')
  const [readings, setReadings] = useState(() => {
    let u = null; try { u = JSON.parse(sessionStorage.getItem('user') || 'null') } catch {}
    return u?.email ? loadFor(u.email) : []
  })
  const [date, setDate] = useState('2026-12-01')
  const [slot, setSlot] = useState('Choose...')
  const [glucose, setGlucose] = useState('')
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    if (user?.email) localStorage.setItem(keyFor(user.email), JSON.stringify(readings))
  }, [readings, user])

  function auth(e) {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) return setMsg('Fill email and password')
    if (isReg && !name.trim()) return setMsg('Fill name')
    let users = {}
    try { users = JSON.parse(localStorage.getItem('sweety_users') || '{}') } catch {}
    if (isReg) {
      if (users[cleanEmail]) return setMsg('This email already has account! Click Log in below.')
      users[cleanEmail] = { name: name.trim(), password }
      localStorage.setItem('sweety_users', JSON.stringify(users))
      const u = { name: name.trim(), email: cleanEmail }
      sessionStorage.setItem('user', JSON.stringify(u)) // FIXED
      setUser(u); setReadings([]); setMsg('')
    } else {
      if (!users[cleanEmail]) return setMsg('No account with this email. Create account first!')
      if (users[cleanEmail].password !== password) return setMsg('Wrong password!')
      const u = { name: users[cleanEmail].name, email: cleanEmail }
      sessionStorage.setItem('user', JSON.stringify(u)) // FIXED
      setUser(u); setReadings(loadFor(cleanEmail)); setMsg('')
    }
    setPassword(''); setEmail(''); setName('')
  }

  // FIXED: logout clears sessionStorage
  function logout() { sessionStorage.removeItem('user'); setUser(null); setReadings([]); setEmail(''); setName(''); setPassword(''); setIsReg(false) }
  function clearMyData() { if (window.confirm('Delete ALL your readings?')) { setReadings([]); if (user?.email) localStorage.setItem(keyFor(user.email), JSON.stringify([])) } }

  const today = readings.filter(r => r.date === date)
  const todaySorted = [...today].sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
  const vals = today.map(r => r.glucose)
  const highest = vals.length ? Math.max(...vals) : 0
  const lowest = vals.length ? Math.min(...vals) : 0
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '0.0'
  const last = todaySorted[todaySorted.length - 1]
  const month = readings.filter(r => r.date.startsWith(date.slice(0, 7)))
  const mVals = month.map(r => r.glucose)
  const mHighest = mVals.length ? Math.max(...mVals) : 0
  const mLowest = mVals.length ? Math.min(...mVals) : 0
  const mAvg = mVals.length ? (mVals.reduce((a, b) => a + b, 0) / mVals.length).toFixed(1) : '0.0'

  function addReading(e) {
    e.preventDefault()
    if (!glucose || slot === 'Choose...') return alert('Choose time slot and glucose!')
    const g = Number(glucose)
    if (g < 20 || g > 600) return alert('Enter glucose between 20 and 600!')
    if (editing) { setReadings(readings.map(r => r.id === editing ? { ...r, date, slot, glucose: g } : r)); setEditing(null) }
    else setReadings([...readings, { id: Date.now(), date, slot, glucose: g }])
    setGlucose(''); setSlot('Choose...')
  }
  function downloadReport() {
    const csv = 'Date,Time Slot,Glucose\n' + readings.map(r => `${r.date},${r.slot},${r.glucose}`).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'sweety-report.csv'; a.click()
  }

  const LEFT = 50, TOP = 30, BOTTOM = 190
  const getX = (i) => LEFT + 30 + (i * (560 / Math.max(1, todaySorted.length - 1 || 1)))
  const getY = (v) => TOP + (1 - Math.min(v, 220) / 220) * (BOTTOM - TOP)
  const points = todaySorted.map((r, i) => `${getX(i)},${getY(r.glucose)}`).join(' ')
  const heading = { fontSize: 20, fontWeight: 800, color: '#16324a', margin: '0 0 12px' }
  const floatCSS = `@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&display=swap'); @keyframes floatUp { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} } .float-letter{ animation: floatUp 2.2s ease-in-out infinite; }`

  if (!user) return (
    <div style={{ minHeight: '100vh', fontFamily: 'sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, position: 'relative', overflow: 'hidden', boxSizing: 'border-box', backgroundImage: `url(${LOGIN_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundColor: '#cfeeff' }}>
      <style>{floatCSS}</style>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.25)' }}></div>
      <div style={{ position: 'relative', zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
        <FloatingSweety size={54} color="#0a5ca0" />
        <p style={{ background: 'rgba(255,255,255,0.92)', padding: '7px 16px', borderRadius: 20, color: '#5a6b7a', fontSize: 14, margin: '14px 0 28px', fontWeight: '600' }}>Track your sugar, live sweeter.</p>
        <div style={{ background: 'rgba(255,255,255,0.96)', padding: '26px 26px 20px', borderRadius: 16, width: 380, maxWidth: '100%', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
          <h3 style={{ margin: '0 0 16px', color: '#16324a', fontSize: 18 }}>{isReg ? 'Create account' : 'Log in'}</h3>
          <form onSubmit={auth} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {isReg && <div><label style={lbl}>Name</label><input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" autoComplete="off" style={inp} /></div>}
            <div><label style={lbl}>Email</label><input type="email" name="sweety-new-email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" autoComplete="off" style={inp} /></div>
            <div><label style={lbl}>Password</label><input type="password" name="sweety-new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="new-password" style={inp} /></div>
            {msg && <p style={{ color: 'red', fontSize: 13, margin: 0 }}>{msg}</p>}
            <button style={{ background: '#00a8e8', color: 'white', border: 'none', padding: '13px', borderRadius: 8, fontWeight: 'bold', fontSize: 15, cursor: 'pointer', marginTop: 4 }}>{isReg ? 'Create Account' : 'Log in'}</button>
          </form>
          <p onClick={() => { setIsReg(!isReg); setMsg(''); setEmail(''); setPassword(''); setName('') }} style={{ textAlign: 'center', color: '#00a8e8', fontWeight: 'bold', fontSize: 13, cursor: 'pointer', margin: '16px 0 0' }}>{isReg ? 'Already have account? Log in' : 'New here? Create an account'}</p>
        </div>
      </div>
    </div>
  )

  return (
    <div style={{ fontFamily: 'sans-serif', background: '#e8f4ff', minHeight: '100vh', paddingBottom: 40, overflowX: 'hidden', boxSizing: 'border-box', width: '100%' }}>
      <style>{floatCSS}</style>
      <div style={{ background: '#0095d9', color: 'white', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxSizing: 'border-box', width: '100%' }}>
        <FloatingSweety size={32} color="#ffffff" />
        <div style={{ whiteSpace: 'nowrap' }}>Hi, {user?.name} <button onClick={logout} style={{ background: 'white', border: 'none', color: '#0095d9', padding: '6px 12px', borderRadius: 20, cursor: 'pointer', fontWeight: 'bold', marginLeft: 8 }}>Log out</button></div>
      </div>
      <div style={{ maxWidth: 900, margin: '20px auto', padding: '0 15px', boxSizing: 'border-box', width: '100%' }}>
        <div style={card}>
          <h3 style={heading}>Add a reading</h3>
          <form onSubmit={addReading} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 140 }}><label style={lbl}>Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} /></div>
            <div style={{ flex: 1, minWidth: 140 }}><label style={lbl}>Time slot</label><select value={slot} onChange={e => setSlot(e.target.value)} style={inp}><option>Choose...</option>{SLOTS.map(s => <option key={s}>{s}</option>)}</select></div>
            <div style={{ flex: 1, minWidth: 140 }}><label style={lbl}>Glucose (mg/dl)</label><input value={glucose} onChange={e => setGlucose(e.target.value)} type="number" placeholder="e.g. 120" style={inp} /></div>
            <button style={{ background: '#0095d9', color: 'white', border: 'none', borderRadius: 8, padding: '10px 18px', height: 40, alignSelf: 'flex-end', fontWeight: 'bold', cursor: 'pointer' }}>{editing ? 'Update reading' : 'Add reading'}</button>
          </form>
        </div>
        <div style={{ ...card, marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start' }}>
            <div>
              <h3 style={heading}>Show reports</h3>
              <div style={{ display: 'flex', gap: 8, marginTop: 2, alignItems: 'center', flexWrap: 'wrap' }}><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} /><span>to</span><input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={clearMyData} style={{ background: '#fdecea', color: '#e74c3c', border: 'none', borderRadius: 8, padding: '10px 12px', fontWeight: 'bold', cursor: 'pointer', height: 40 }}>Clear My Data</button>
              <button onClick={downloadReport} style={{ background: '#0095d9', color: 'white', border: 'none', borderRadius: 8, padding: '10px 16px', fontWeight: 'bold', cursor: 'pointer', height: 40 }}>⬇ Download Report</button>
            </div>
          </div>
          <h3 style={{ ...heading, marginTop: 20 }}>Daily</h3><p style={{ color: '#888', fontSize: 13 }}>{date} • {today.length} readings • Logged in as {user.email}</p>
          {today.length === 0 && <p style={{ background: '#e8f7ff', padding: 12, borderRadius: 8, color: '#006b9c', fontWeight: 'bold' }}>Welcome {user.name}! No readings yet. Add your first reading above! 👆</p>}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={stat}><small style={{ color: '#0095d9', fontWeight: 'bold' }}>LATEST READING</small><h1 style={{ margin: '4px 0' }}>{last ? last.glucose : '--'} <span style={{ fontSize: 14 }}>mg/dL</span></h1><small>{last ? last.slot : ''}</small></div>
            <div style={stat}><small>HIGHEST</small><h2>{highest}</h2></div><div style={stat}><small>LOWEST</small><h2>{lowest}</h2></div><div style={stat}><small>AVERAGE</small><h2>{avg}</h2></div><div style={stat}><small>READINGS</small><h2>{today.length}</h2></div>
          </div>
          {todaySorted.length > 0 && (
            <div style={{ background: 'white', border: '1px solid #eee', borderRadius: 12, padding: '10px 6px 0', marginTop: 18, overflowX: 'auto' }}>
              <div style={{ fontSize: 15, fontWeight: 'bold', color: '#16324a', paddingLeft: 10 }}>Glucose Trend - {date}</div>
              <svg viewBox="0 0 700 235" style={{ width: '100%', minWidth: 480, height: 'auto', display: 'block', overflow: 'visible' }}>
                <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke="#333" strokeWidth="1.5" />
                <line x1={LEFT} y1={BOTTOM} x2={670} y2={BOTTOM} stroke="#333" strokeWidth="1.5" />
                {[0, 50, 100, 150, 200].map(v => (
                  <g key={v}>
                    <line x1={LEFT} y1={getY(v)} x2={670} y2={getY(v)} stroke="#eee" strokeWidth="1" />
                    <text x={LEFT - 8} y={getY(v) + 5} textAnchor="end" fontSize="14" fontWeight="700" fill="#000">{v}</text>
                  </g>
                ))}
                <polyline points={points} fill="none" stroke="#0095d9" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
                {todaySorted.map((r, i) => (
                  <g key={r.id}>
                    <circle cx={getX(i)} cy={getY(r.glucose)} r="7" fill="#0095d9" stroke="white" strokeWidth="2.5" />
                    <text x={getX(i)} y={getY(r.glucose) - 14} textAnchor="middle" fontSize="15" fontWeight="900" fill="#000">{r.glucose}</text>
                    <text x={getX(i)} y={BOTTOM + 18} textAnchor="middle" fontSize="12" fontWeight="700" fill="#333">{r.slot.includes('fasting') ? 'Morning' : r.slot.replace('After ', '')}</text>
                    <text x={getX(i)} y={BOTTOM + 33} textAnchor="middle" fontSize="11" fill="#777">{r.slot.includes('fasting') ? '(fasting)' : ''}</text>
                  </g>
                ))}
                <text x={18} y={110} fontSize="12" fontWeight="700" fill="#333" transform="rotate(-90 18 110)" textAnchor="middle">mg/dL</text>
              </svg>
            </div>
          )}
          <div style={{ marginTop: 8 }}>{todaySorted.map(r => { const st = getStatus(r.glucose, r.slot); return (<div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #eee', flexWrap: 'wrap', gap: 8 }}><span>{r.slot}</span><span><span style={{ background: st.color, color: 'white', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 'bold' }}>{r.glucose} mg/dL • {st.label}</span> <button onClick={() => { setEditing(r.id); setDate(r.date); setSlot(r.slot); setGlucose(r.glucose); window.scrollTo(0, 0) }} style={smallBtn}>Edit</button> <button onClick={() => setReadings(readings.filter(x => x.id !== r.id))} style={{ ...smallBtn, color: '#e74c3c', background: '#fdecea' }}>Delete</button></span></div>) })}</div>
        </div>
        <div style={{ ...card, marginTop: 16 }}><h3 style={heading}>Month to date</h3><p style={{ color: '#888', fontSize: 13 }}>{date.slice(0, 7)} • {month.length} readings</p><div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}><div><small>HIGHEST</small><h2>{mHighest}</h2></div><div><small>LOWEST</small><h2>{mLowest}</h2></div><div><small>AVERAGE</small><h2>{mAvg}</h2></div><div><small>READINGS</small><h2>{month.length}</h2></div></div></div>
      </div>
    </div>
  )
}

const lbl = { fontSize: 13, color: '#333', display: 'block', marginBottom: 6, fontWeight: '600' }
const inp = { padding: '12px', borderRadius: 8, border: '1px solid #ddd', minWidth: 120, width: '100%', boxSizing: 'border-box', fontSize: 14, background: 'white' }
const card = { background: 'white', borderRadius: 14, padding: 20, boxSizing: 'border-box', width: '100%', overflow: 'hidden' }
const stat = { background: '#e8f4ff', padding: 16, borderRadius: 12, flex: 1, minWidth: 110, textAlign: 'center' }
const smallBtn = { background: '#e8f4ff', border: 'none', padding: '5px 10px', borderRadius: 6, cursor: 'pointer', color: '#0095d9', fontWeight: 'bold', marginLeft: 6 }

export default App