// worker/src/routes/settings.routes.ts
import type { FastifyInstance } from 'fastify';
import { authMiddleware } from './auth.middleware.js';
import { getAllSettings, setSetting } from '../services/settings.service.js';

export async function settingsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/settings', async () => {
    return { settings: await getAllSettings() };
  });

  app.put('/api/settings/:key', async (req) => {
    const { key } = req.params as { key: string };
    const { value } = req.body as { value: unknown };
    await setSetting(key, value);
    return { ok: true };
  });
}
