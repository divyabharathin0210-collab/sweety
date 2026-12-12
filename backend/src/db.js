const { Pool, types } = require('pg');

// Return DATE columns as plain 'YYYY-MM-DD' strings (avoids timezone surprises).
types.setTypeParser(1082, (v) => v);

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
