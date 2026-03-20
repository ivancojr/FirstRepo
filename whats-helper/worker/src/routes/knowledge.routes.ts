// worker/src/routes/knowledge.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';
import type { EmbeddingService } from '../services/embedding.service.js';

export async function knowledgeRoutes(
  app: FastifyInstance,
  opts: { embeddingService: EmbeddingService }
): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/knowledge', async () => {
    const { rows } = await query(
      `SELECT kd.*, (SELECT COUNT(*) FROM ai_response_log arl
        JOIN messages m ON m.id = arl.message_id
        WHERE arl.prompt LIKE '%' || kd.title || '%') AS usage_count
       FROM knowledge_docs kd ORDER BY updated_at DESC`
    );
    return { docs: rows };
  });

  app.post('/api/knowledge', async (req) => {
    const { title, content, source } = req.body as { title: string; content: string; source: string };
    const { rows } = await query<{ id: string }>(
      `INSERT INTO knowledge_docs (title, content, source) VALUES ($1, $2, $3) RETURNING id`,
      [title, content, source]
    );
    // Generate embedding async
    const docId = rows[0].id;
    const embedding = await opts.embeddingService.embed(`${title}\n${content}`);
    await opts.embeddingService.storeDocEmbedding(docId, embedding);
    return { id: docId };
  });

  app.put('/api/knowledge/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { title, content, source, active } = req.body as {
      title?: string; content?: string; source?: string; active?: boolean;
    };
    const updates: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [];
    let idx = 1;
    if (title !== undefined) { updates.push(`title = $${idx++}`); params.push(title); }
    if (content !== undefined) { updates.push(`content = $${idx++}`); params.push(content); }
    if (source !== undefined) { updates.push(`source = $${idx++}`); params.push(source); }
    if (active !== undefined) { updates.push(`active = $${idx++}`); params.push(active); }
    params.push(id);
    await query(`UPDATE knowledge_docs SET ${updates.join(', ')} WHERE id = $${idx}`, params);
    // Re-embed if content changed
    if (title !== undefined || content !== undefined) {
      const { rows } = await query<{ title: string; content: string }>(
        `SELECT title, content FROM knowledge_docs WHERE id = $1`, [id]
      );
      if (rows.length > 0) {
        const embedding = await opts.embeddingService.embed(`${rows[0].title}\n${rows[0].content}`);
        await opts.embeddingService.storeDocEmbedding(id, embedding);
      }
    }
    return { ok: true };
  });

  app.delete('/api/knowledge/:id', async (req) => {
    const { id } = req.params as { id: string };
    await query(`DELETE FROM knowledge_docs WHERE id = $1`, [id]);
    return { ok: true };
  });
}
