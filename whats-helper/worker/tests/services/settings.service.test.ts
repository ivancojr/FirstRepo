import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { setupTestDb, teardownTestDb, cleanTables } from '../helpers/test-db.js';
import { getSetting, setSetting } from '../../src/services/settings.service.js';

describe('SettingsService', () => {
  beforeAll(() => setupTestDb());
  afterAll(() => teardownTestDb());
  beforeEach(() => cleanTables());

  it('reads default settings', async () => {
    const threshold = await getSetting<number>('ai_auto_reply_threshold');
    expect(threshold).toBe(0.85);
  });

  it('updates a setting', async () => {
    await setSetting('ai_auto_reply_threshold', 0.7);
    const threshold = await getSetting<number>('ai_auto_reply_threshold');
    expect(threshold).toBe(0.7);
  });

  it('returns null for unknown key', async () => {
    const val = await getSetting('nonexistent');
    expect(val).toBeNull();
  });
});
