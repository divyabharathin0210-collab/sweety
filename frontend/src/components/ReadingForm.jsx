import { useState } from 'react';
import { api } from '../api.js';
import { SLOTS, localToday, validateReading } from '../validation.js';

export default function ReadingForm({ date: initialDate, editing, onSaved, onCancel }) {
  const [form, setForm] = useState({
    date: editing?.date || initialDate,
    slot: editing?.slot || '',
    value: editing ? String(editing.value) : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const problem = validateReading(form);
    if (problem) return setError(problem);
    setError('');
    setBusy(true);
    try {
      const body = { ...form, value: Number(form.value) };
      await api(editing ? `/readings/${editing.id}` : '/readings', {
        method: editing ? 'PUT' : 'POST',
        body,
      });
      setForm({ ...form, slot: '', value: '' });
      onSaved(form.date);
    } catch (err) {
      setError(err.message); // e.g. duplicate slot / max per day from the server
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card reading-form">
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
      <div className="row">
        <label>Date <input type="date" max={localToday()} value={form.date} onChange={set('date')} /></label>
        <label>
          Time slot
          <select value={form.slot} onChange={set('slot')}>
            <option value="">Choose…</option>
            {SLOTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        <label>Glucose (mg/dl) <input inputMode="numeric" value={form.value} onChange={set('value')} /></label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row actions">
        <button disabled={busy}>{editing ? 'Save changes' : 'Add reading'}</button>
        {editing && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
