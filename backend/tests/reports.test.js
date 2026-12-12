const { getRanges, summarize, buildReport } = require('../src/lib/reports');

describe('getRanges', () => {
  test('example from the brief (15 Oct 2026)', () => {
    expect(getRanges('2026-10-15')).toEqual({
      daily: { from: '2026-10-15', to: '2026-10-15' },
      monthToDate: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  test('January looks back to December of the previous year', () => {
    expect(getRanges('2027-01-10').monthly).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  test('handles leap-year February', () => {
    expect(getRanges('2028-03-05').monthly).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  test('1st of the month: month-to-date is a single day', () => {
    expect(getRanges('2026-10-01').monthToDate).toEqual({ from: '2026-10-01', to: '2026-10-01' });
  });
});

describe('summarize', () => {
  test('empty list gives nulls and count 0', () => {
    expect(summarize([])).toEqual({ count: 0, highest: null, lowest: null, average: null });
  });

  test('highest, lowest, count and average rounded to 1 decimal', () => {
    const r = [{ value: 100 }, { value: 101 }, { value: 140 }]; // avg 113.666...
    expect(summarize(r)).toEqual({ count: 3, highest: 140, lowest: 100, average: 113.7 });
  });

  test('average of 100,101,101,101 is 100.8', () => {
    expect(summarize([{ value: 100 }, { value: 101 }, { value: 101 }, { value: 101 }]).average).toBe(100.8);
  });
});

describe('buildReport', () => {
  const rows = [
    { id: 1, date: '2026-09-10', slot: 'morning', value: 90 },
    { id: 2, date: '2026-09-30', slot: 'after_dinner', value: 200 },
    { id: 3, date: '2026-10-02', slot: 'morning', value: 100 },
    { id: 4, date: '2026-10-15', slot: 'after_lunch', value: 160 },
    { id: 5, date: '2026-10-15', slot: 'morning', value: 120 },
  ];
  const report = buildReport(rows, '2026-10-15');

  test('daily only includes the selected date, ordered by slot', () => {
    expect(report.daily.readings.map((r) => r.slot)).toEqual(['morning', 'after_lunch']);
    expect(report.daily.stats.count).toBe(2);
  });

  test('month-to-date covers 1st through selected date', () => {
    expect(report.monthToDate.stats).toEqual({ count: 3, highest: 160, lowest: 100, average: 126.7 });
  });

  test('monthly covers the whole previous month only', () => {
    expect(report.monthly.stats).toEqual({ count: 2, highest: 200, lowest: 90, average: 145 });
  });

  test('empty periods report count 0', () => {
    expect(buildReport([], '2026-10-15').daily.stats.count).toBe(0);
  });
});
