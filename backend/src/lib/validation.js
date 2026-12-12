const SLOTS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};
const SLOT_KEYS = Object.keys(SLOTS);
const MIN_VALUE = 40;
const MAX_VALUE = 600;
const MAX_PER_DAY = 4;

const isSlot = (s) => typeof s === 'string' && Object.prototype.hasOwnProperty.call(SLOTS, s);

/** Today as YYYY-MM-DD (UTC). Assumption documented in the README. */
function todayString(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function isValidDateString(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Date-only validation shared by readings and reports. Returns a message or null. */
function validateDate(date, today = todayString()) {
  if (!isValidDateString(date)) return 'Please enter a valid date.';
  if (date > today) return 'Date cannot be in the future.';
  return null;
}

/**
 * Checks everything that can be checked without the database.
 * Returns { errors: [{field, message}], clean: {value, slot, date} }.
 */
function validateReadingInput(input = {}, today = todayString()) {
  const { value, slot, date } = input;
  const errors = [];

  let num = value;
  if (value === undefined || value === null || String(value).trim() === '') {
    errors.push({ field: 'value', message: 'Please enter a glucose value.' });
  } else {
    if (typeof value === 'string') num = /^\s*-?\d+\s*$/.test(value) ? Number(value) : NaN;
    if (!Number.isInteger(num) || num < MIN_VALUE || num > MAX_VALUE) {
      errors.push({
        field: 'value',
        message: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
      });
    }
  }

  if (!isSlot(slot)) errors.push({ field: 'slot', message: 'Please choose a time slot.' });

  const dateError = validateDate(date, today);
  if (dateError) errors.push({ field: 'date', message: dateError });

  return { errors, clean: { value: num, slot, date } };
}

function duplicateSlotMessage(slot) {
  const label = SLOTS[slot];
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

const MAX_PER_DAY_MESSAGE = `You can add only ${MAX_PER_DAY} readings per day.`;

module.exports = {
  SLOTS,
  SLOT_KEYS,
  MIN_VALUE,
  MAX_VALUE,
  MAX_PER_DAY,
  MAX_PER_DAY_MESSAGE,
  todayString,
  isValidDateString,
  validateDate,
  validateReadingInput,
  duplicateSlotMessage,
};
