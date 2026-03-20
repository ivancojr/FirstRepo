// worker/tests/routes/conversations.routes.test.ts
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { conversationsRoutes } from '../../src/routes/conversations.routes.js';
import { setupTestDb, teardownTestDb, cleanTables } from '../helpers/test-db.js';
import { query } from '../../src/db/client.js';

describe('Conversations Routes', () => {
  const app = Fastify();
  const API_KEY = 'test-key';

  beforeAll(async () => {
    process.env.WORKER_API_KEY = API_KEY;
    await setupTestDb();
    app.register(conversationsRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await teardownTestDb();
  });

  beforeEach(() => cleanTables());

  it('returns empty list when no conversations', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/conversations',
      headers: { 'x-api-key': API_KEY },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).conversations).toEqual([]);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/conversations' });
    expect(res.statusCode).toBe(401);
  });
});
