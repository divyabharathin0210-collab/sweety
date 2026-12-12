const { SLOT_KEYS } = require('./validation');

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.toISOString().slice(0, 10);

/** Date ranges for the three reports, all as inclusive YYYY-MM-DD strings. */
function getRanges(date) {
  const [y, m] = date.split('-').map(Number);
  return {
    daily: { from: date, to: date },
    monthToDate: { from: `${y}-${pad(m)}-01`, to: date },
    // Day 0 of the current month is the last day of the previous month (handles Jan -> Dec).
    monthly: {
      from: iso(new Date(Date.UTC(y, m - 2, 1))),
      to: iso(new Date(Date.UTC(y, m - 1, 0))),
    },
  };
}

/** highest / lowest / average (1 decimal) / count. Nulls when there is no data. */
function summarize(readings) {
  const count = readings.length;
  if (count === 0) return { count: 0, highest: null, lowest: null, average: null };
  const values = readings.map((r) => r.value);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum * 10) / count) / 10, // integer maths first to avoid float drift
  };
}

const inRange = (r, { from, to }) => r.date >= from && r.date <= to;

/** rows: [{ id, date, slot, value }] covering at least the previous month up to `date`. */
function buildReport(rows, date) {
  const ranges = getRanges(date);
  const section = (range) => ({ range, stats: summarize(rows.filter((r) => inRange(r, range))) });

  const daily = section(ranges.daily);
  daily.readings = rows
    .filter((r) => inRange(r, ranges.daily))
    .sort((a, b) => SLOT_KEYS.indexOf(a.slot) - SLOT_KEYS.indexOf(b.slot));

  return { date, daily, monthToDate: section(ranges.monthToDate), monthly: section(ranges.monthly) };
}

module.exports = { getRanges, summarize, buildReport };
