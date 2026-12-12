import { formatRange } from '../validation.js';

export default function ReportCard({ title, section, children }) {
  const { range, stats } = section;
  return (
    <section className="card report">
      <h3>{title}</h3>
      <p className="muted">{formatRange(range)}</p>
      {stats.count === 0 ? (
        <p className="empty">No readings for this period yet.</p>
      ) : (
        <dl className="stats">
          <div><dt>Highest</dt><dd>{stats.highest}</dd></div>
          <div><dt>Lowest</dt><dd>{stats.lowest}</dd></div>
          <div><dt>Average</dt><dd>{stats.average.toFixed(1)}</dd></div>
          <div><dt>Readings</dt><dd>{stats.count}</dd></div>
        </dl>
      )}
      {children}
    </section>
  );
}
