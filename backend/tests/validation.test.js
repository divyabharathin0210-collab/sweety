const {
  validateReadingInput,
  validateDate,
  duplicateSlotMessage,
  MAX_PER_DAY_MESSAGE,
} = require('../src/lib/validation');

const TODAY = '2026-10-15';
const check = (input) => validateReadingInput(input, TODAY);
const messages = (input) => check(input).errors.map((e) => e.message);
const ok = { value: 110, slot: 'morning', date: '2026-10-15' };

describe('validateReadingInput', () => {
  test('accepts a valid reading', () => {
    expect(check(ok).errors).toEqual([]);
  });

  test.each([undefined, null, ''])('requires a value (%p)', (value) => {
    expect(messages({ ...ok, value })).toContain('Please enter a glucose value.');
  });

  test.each([39, 601, 99.5, 'abc', '12.5', -5])('rejects out-of-range or non-integer value %p', (value) => {
    expect(messages({ ...ok, value })).toContain('Value must be between 40 and 600 mg/dl.');
  });

  test.each([40, 600, '120'])('accepts boundary / numeric-string value %p', (value) => {
    expect(check({ ...ok, value }).errors).toEqual([]);
  });

  test('converts numeric strings to numbers', () => {
    expect(check({ ...ok, value: '120' }).clean.value).toBe(120);
  });

  test('rejects unknown slots, including prototype keys', () => {
    expect(messages({ ...ok, slot: 'midnight' })).toContain('Please choose a time slot.');
    expect(messages({ ...ok, slot: 'constructor' })).toContain('Please choose a time slot.');
  });

  test('rejects future dates but allows today', () => {
    expect(messages({ ...ok, date: '2026-10-16' })).toContain('Date cannot be in the future.');
    expect(check({ ...ok, date: '2026-10-15' }).errors).toEqual([]);
  });

  test('rejects impossible dates', () => {
    expect(validateDate('2026-02-30', TODAY)).toBe('Please enter a valid date.');
    expect(validateDate('15/10/2026', TODAY)).toBe('Please enter a valid date.');
  });
});

describe('messages', () => {
  test('duplicate slot message picks a/an', () => {
    expect(duplicateSlotMessage('after_lunch')).toBe('You already have an After lunch reading for this date.');
    expect(duplicateSlotMessage('morning')).toBe('You already have a Morning (fasting) reading for this date.');
  });

  test('max per day message', () => {
    expect(MAX_PER_DAY_MESSAGE).toBe('You can add only 4 readings per day.');
  });
});
