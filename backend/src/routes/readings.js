const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/auth');
const {
  SLOTS,
  MAX_PER_DAY,
  MAX_PER_DAY_MESSAGE,
  validateReadingInput,
  validateDate,
  duplicateSlotMessage,
} = require('../lib/validation');

const router = express.Router();
router.use(requireAuth);

const COLUMNS = 'id, reading_date AS date, slot, value';
const format = (r) => ({ ...r, slotLabel: SLOTS[r.slot] });
const parseId = (v) => (/^\d+$/.test(v) ? Number(v) : null);

/** DB-backed rules. Max-per-day is checked first, then duplicate slot. */
async function findConflict(client, userId, { date, slot }, excludeId = null) {
  const { rows } = await client.query(
    `SELECT slot FROM readings
      WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );
  if (rows.length >= MAX_PER_DAY) return MAX_PER_DAY_MESSAGE;
  if (rows.some((r) => r.slot === slot)) return duplicateSlotMessage(slot);
  return null;
}

/** Runs `write(client)` in a transaction after locking the user row, so two
 *  simultaneous requests can't both slip past the "4 per day" check.
 *  Returns the written row, or undefined if it already sent an error response. */
async function guardedWrite(req, res, next, clean, excludeId, write) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [req.userId]);
    const conflict = await findConflict(client, req.userId, clean, excludeId);
    if (conflict) {
      await client.query('ROLLBACK');
      res.status(409).json({ error: conflict });
      return undefined;
    }
    const result = await write(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') res.status(409).json({ error: duplicateSlotMessage(clean.slot) });
    else next(err);
    return undefined;
  } finally {
    client.release();
  }
}

// GET /readings?date=YYYY-MM-DD&page=1&limit=20
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const params = [req.userId];
    let where = 'user_id = $1';
    if (req.query.date) {
      const err = validateDate(req.query.date);
      if (err) return res.status(422).json({ error: err });
      params.push(req.query.date);
      where += ' AND reading_date = $2';
    }
    const total = (await pool.query(`SELECT COUNT(*)::int AS n FROM readings WHERE ${where}`, params)).rows[0].n;
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM readings WHERE ${where}
        ORDER BY reading_date DESC,
          CASE slot WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2
                    WHEN 'after_lunch' THEN 3 ELSE 4 END
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      params
    );
    res.json({ data: rows.map(format), page, limit, total });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  const { errors, clean } = validateReadingInput(req.body);
  if (errors.length) return res.status(422).json({ error: errors[0].message, errors });

  const created = await guardedWrite(req, res, next, clean, null, async (client) => {
    const { rows } = await client.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
      [req.userId, clean.date, clean.slot, clean.value]
    );
    return rows[0];
  });
  if (created) res.status(201).json(format(created));
});

router.put('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ error: 'Reading not found.' });

  const { errors, clean } = validateReadingInput(req.body);
  if (errors.length) return res.status(422).json({ error: errors[0].message, errors });

  try {
    const owned = await pool.query('SELECT 1 FROM readings WHERE id = $1 AND user_id = $2', [id, req.userId]);
    if (!owned.rowCount) return res.status(404).json({ error: 'Reading not found.' });
  } catch (err) {
    return next(err);
  }

  const updated = await guardedWrite(req, res, next, clean, id, async (client) => {
    const { rows } = await client.query(
      `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = now()
        WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
      [clean.date, clean.slot, clean.value, id, req.userId]
    );
    return rows[0];
  });
  if (updated) res.json(format(updated));
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const result = id && (await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, req.userId]));
    if (!result || !result.rowCount) return res.status(404).json({ error: 'Reading not found.' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
