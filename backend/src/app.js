const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());

// ===== IN-MEMORY DATA =====
let users = [
  { id: 1, name: 'Test User', email: 'test@test.com', password: '123456' }
];

let readings = [];

function makeToken(user) {
  return Buffer.from(user.id + ':' + user.email + ':' + Date.now()).toString('base64');
}

// ===== NEW: AUTH CHECK MIDDLEWARE =====
function checkAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please login first' });
  }
  const token = auth.split(' ')[1];
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [id, email] = decoded.split(':');
    const user = users.find(u => u.id == id && u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid token, please login again' });
    }
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token, please login again' });
  }
}

function handleRegister(req, res) {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, password required' });
  }
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'User already exists, please login' });
  }
  const newUser = { id: users.length + 1, name, email, password };
  users.push(newUser);
  const token = makeToken(newUser);
  res.json({ token, user: { id: newUser.id, name, email } });
}

function handleLogin(req, res) {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }
  const token = makeToken(user);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
}

function handleGetReadings(req, res) {
  res.json(readings);
}

function handleAddReading(req, res) {
  const { value, glucose, type, notes, date, time } = req.body;
  const newReading = {
    id: readings.length + 1,
    value: value || glucose,
    glucose: value || glucose,
    type: type || 'fasting',
    notes: notes || '',
    date: date || new Date().toISOString().split('T')[0],
    time: time || new Date().toLocaleTimeString(),
    created_at: new Date().toISOString(),
    userId: req.user.id
  };
  readings.push(newReading);
  res.json(newReading);
}

function handleReport(req, res) {
  res.json({
    total: readings.length,
    average: readings.length ? (readings.reduce((s, r) => s + Number(r.value || r.glucose || 0), 0) / readings.length).toFixed(1) : 0,
    readings: readings
  });
}

// ===== HEALTH =====
app.get('/api/health', (req, res) => res.json({ ok: true, message: 'Sweety API running' }));
app.get('/health', (req, res) => res.json({ ok: true, message: 'Sweety API running' }));

// ===== AUTH =====
app.post('/api/auth/register', handleRegister);
app.post('/api/auth/login', handleLogin);
app.post('/auth/register', handleRegister);
app.post('/auth/login', handleLogin);

// ===== READINGS - NOW PROTECTED WITH checkAuth =====
app.get('/api/readings', checkAuth, handleGetReadings);
app.post('/api/readings', checkAuth, handleAddReading);
app.get('/api/report', checkAuth, handleReport);
app.get('/api/report-card', checkAuth, handleReport);

app.get('/readings', checkAuth, handleGetReadings);
app.post('/readings', checkAuth, handleAddReading);
app.get('/report', checkAuth, handleReport);
app.get('/report-card', checkAuth, handleReport);

module.exports = app;