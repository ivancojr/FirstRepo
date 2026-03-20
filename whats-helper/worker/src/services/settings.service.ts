import { query } from '../db/client.js';

export async function getSetting<T = unknown>(key: string): Promise<T | null> {
  const { rows } = await query<{ value: T }>(
    'SELECT value FROM settings WHERE key = $1',
    [key]
  );
  return rows.length > 0 ? rows[0].value : null;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
    [key, JSON.stringify(value)]
  );
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const { rows } = await query<{ key: string; value: unknown }>(
    'SELECT key, value FROM settings'
  );
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
