// worker/src/routes/conversations.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function conversationsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  // List conversations with filters
  app.get('/api/conversations', async (req) => {
    const { status, category, search, limit = 50, offset = 0 } = req.query as Record<string, string>;
    let sql = `
      SELECT c.*, co.name AS contact_name, co.phone AS contact_phone, co.push_name, co.tags AS contact_tags,
        (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message
      FROM conversations c
      LEFT JOIN contacts co ON c.contact_id = co.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let idx = 1;

    if (status) { sql += ` AND c.status = $${idx++}`; params.push(status); }
    if (category) { sql += ` AND c.category = $${idx++}`; params.push(category); }
    if (search) { sql += ` AND (co.name ILIKE $${idx} OR co.phone ILIKE $${idx})`; params.push(`%${search}%`); idx++; }

    sql += ` ORDER BY c.last_message_at DESC NULLS LAST LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(Number(limit), Number(offset));

    const { rows } = await query(sql, params);
    return { conversations: rows };
  });

  // Get single conversation
  app.get('/api/conversations/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { rows } = await query(
      `SELECT c.*, co.name AS contact_name, co.phone AS contact_phone, co.push_name, co.tags AS contact_tags, co.notes AS contact_notes
       FROM conversations c LEFT JOIN contacts co ON c.contact_id = co.id WHERE c.id = $1`,
      [id]
    );
    return rows[0] ?? null;
  });

  // Resolve conversation
  app.patch('/api/conversations/:id/resolve', async (req) => {
    const { id } = req.params as { id: string };
    await query(`UPDATE conversations SET status = 'resolved', resolved_at = NOW() WHERE id = $1`, [id]);
    return { ok: true };
  });
}
