// worker/tests/helpers/test-db.ts
import { getPool, closeDb } from '../../src/db/client.js';
import { migrate } from '../../src/db/migrate.js';

export async function setupTestDb(): Promise<void> {
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    'postgresql://whats:whats@localhost:5432/whats_helper_test';
  await migrate();
}

export async function teardownTestDb(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
  `);
  await closeDb();
}

export async function cleanTables(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    TRUNCATE contacts, conversations, messages, knowledge_docs, ai_response_log, settings CASCADE;
    INSERT INTO settings (key, value) VALUES
      ('ai_auto_reply_threshold', '0.85'),
      ('ai_model', '"anthropic/claude-sonnet-4.6"'),
      ('group_reply_mode', '"mention_only"');
  `);
}
