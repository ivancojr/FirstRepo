import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function migrate(): Promise<void> {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error('DATABASE_URL not set');

  // Use psql for migrations — it handles multi-statement SQL correctly
  execFileSync('psql', [dbUrl, '-c', 'CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT NOW())'], { stdio: 'pipe' });

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  // Get applied migrations
  const result = execFileSync('psql', [dbUrl, '-t', '-c', 'SELECT name FROM _migrations ORDER BY name'], { stdio: 'pipe' }).toString();
  const appliedSet = new Set(
    result.split('\n').map((s) => s.trim()).filter((s) => s.length > 0)
  );

  for (const file of files) {
    if (appliedSet.has(file)) continue;
    const sqlFile = path.join(migrationsDir, file);

    try {
      execFileSync('psql', [dbUrl, '-f', sqlFile], { stdio: 'pipe' });
      execFileSync('psql', [dbUrl, '-c', `INSERT INTO _migrations (name) VALUES ('${file}')`], { stdio: 'pipe' });
      console.log(`Migration applied: ${file}`);
    } catch (err) {
      throw new Error(`Migration failed: ${file} — ${(err as Error).message}`);
    }
  }
}
