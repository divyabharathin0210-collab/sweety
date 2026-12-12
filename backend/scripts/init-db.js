require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query(fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8'));
  await client.end();
  console.log('Database tables are ready.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
