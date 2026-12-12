const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/auth');
const { todayString, validateDate, SLOTS } = require('../lib/validation');
const { getRanges, buildReport } = require('../lib/reports');

const router = express.Router();
router.use(requireAuth);

// GET /reports?date=YYYY-MM-DD  (defaults to today)
router.get('/', async (req, res, next) => {
  try {
    const date = req.query.date || todayString();
    const err = validateDate(date);
    if (err) return res.status(422).json({ error: err });

    // One query covering the previous month through the selected date.
    const { monthly } = getRanges(date);
    const { rows } = await pool.query(
      `SELECT id, reading_date AS date, slot, value FROM readings
        WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
      [req.userId, monthly.from, date]
    );
    const report = buildReport(rows, date);
    report.daily.readings = report.daily.readings.map((r) => ({ ...r, slotLabel: SLOTS[r.slot] }));
    res.json(report);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
