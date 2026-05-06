// Run once: node migrate-seen.js
const pool = require('./config/db');

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS message_reads (
      message_id  INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      read_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (message_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_message_reads_message ON message_reads(message_id);
    CREATE INDEX IF NOT EXISTS idx_message_reads_user   ON message_reads(user_id);
  `);
  console.log('✅ message_reads table ready');
  await pool.end();
}

migrate().catch(err => { console.error(err); process.exit(1); });
