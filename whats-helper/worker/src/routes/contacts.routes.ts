// worker/src/routes/contacts.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function contactsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/contacts', async (req) => {
    const { search, tag, limit = 50, offset = 0 } = req.query as Record<string, string>;
    let sql = `SELECT * FROM contacts WHERE 1=1`;
    const params: unknown[] = [];
    let idx = 1;
    if (search) { sql += ` AND (name ILIKE $${idx} OR phone ILIKE $${idx})`; params.push(`%${search}%`); idx++; }
    if (tag) { sql += ` AND $${idx} = ANY(tags)`; params.push(tag); idx++; }
    sql += ` ORDER BY last_message_at DESC NULLS LAST LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(Number(limit), Number(offset));
    const { rows } = await query(sql, params);
    return { contacts: rows };
  });

  app.patch('/api/contacts/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { name, tags, notes } = req.body as { name?: string; tags?: string[]; notes?: string };
    const updates: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    if (name !== undefined) { updates.push(`name = $${idx++}`); params.push(name); }
    if (tags !== undefined) { updates.push(`tags = $${idx++}`); params.push(tags); }
    if (notes !== undefined) { updates.push(`notes = $${idx++}`); params.push(notes); }
    if (updates.length === 0) return { ok: true };
    params.push(id);
    await query(`UPDATE contacts SET ${updates.join(', ')} WHERE id = $${idx}`, params);
    return { ok: true };
  });
}
