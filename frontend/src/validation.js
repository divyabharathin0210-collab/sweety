// Mirrors the server rules so people get instant feedback. The server stays the source of truth.
export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function validateReading({ value, slot, date }) {
  if (String(value).trim() === '') return 'Please enter a glucose value.';
  if (!/^\d+$/.test(String(value).trim()) || Number(value) < 40 || Number(value) > 600)
    return 'Value must be between 40 and 600 mg/dl.';
  if (!slot) return 'Please choose a time slot.';
  if (!date) return 'Please enter a valid date.';
  if (date > localToday()) return 'Date cannot be in the future.';
  return null;
}

export const formatDate = (s) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });

export const formatRange = ({ from, to }) =>
  from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
