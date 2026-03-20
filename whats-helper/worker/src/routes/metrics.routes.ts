// worker/src/routes/metrics.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function metricsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/metrics', async () => {
    const [openConvs, waitingConvs, totalToday, aiSentToday, costToday] = await Promise.all([
      query(`SELECT COUNT(*) as count FROM conversations WHERE status = 'open'`),
      query(`SELECT COUNT(*) as count FROM conversations WHERE status = 'waiting_human'`),
      query(`SELECT COUNT(*) as count FROM messages WHERE direction = 'inbound' AND created_at > CURRENT_DATE`),
      query(`SELECT COUNT(*) as count FROM ai_response_log WHERE auto_sent = true AND created_at > CURRENT_DATE`),
      query(`SELECT COALESCE(SUM(cost_cents), 0) as total FROM ai_response_log WHERE created_at > CURRENT_DATE`),
    ]);

    const totalMessages = Number(totalToday.rows[0].count);
    const aiSent = Number(aiSentToday.rows[0].count);

    return {
      openConversations: Number(openConvs.rows[0].count),
      waitingHuman: Number(waitingConvs.rows[0].count),
      totalMessagesToday: totalMessages,
      aiResolvedToday: aiSent,
      aiResolvedPercent: totalMessages > 0 ? Math.round((aiSent / totalMessages) * 100) : 0,
      costTodayCents: Number(costToday.rows[0].total),
    };
  });
}
