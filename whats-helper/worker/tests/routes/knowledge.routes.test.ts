// worker/tests/routes/knowledge.routes.test.ts
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import Fastify from 'fastify';
import { knowledgeRoutes } from '../../src/routes/knowledge.routes.js';
import { setupTestDb, teardownTestDb, cleanTables } from '../helpers/test-db.js';

const mockEmbeddingService = {
  embed: vi.fn().mockResolvedValue([0.1, 0.2, 0.3]),
  storeDocEmbedding: vi.fn().mockResolvedValue(undefined),
};

describe('Knowledge Routes', () => {
  const app = Fastify();
  const API_KEY = 'test-key';

  beforeAll(async () => {
    process.env.WORKER_API_KEY = API_KEY;
    await setupTestDb();
    app.register(knowledgeRoutes, { embeddingService: mockEmbeddingService as any });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await teardownTestDb();
  });

  beforeEach(() => cleanTables());

  it('returns empty list when no docs', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/knowledge',
      headers: { 'x-api-key': API_KEY },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).docs).toEqual([]);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/knowledge' });
    expect(res.statusCode).toBe(401);
  });
});
