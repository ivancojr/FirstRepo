import type { FastifyInstance, FastifyPluginOptions } from 'fastify';
import type { Queue } from 'bullmq';
import type { WhatsAppProvider } from '../providers/whatsapp.provider.js';

interface WebhookRoutesOptions extends FastifyPluginOptions {
  queue: Queue;
  provider: WhatsAppProvider;
}

export async function webhookRoutes(
  app: FastifyInstance,
  opts: WebhookRoutesOptions
): Promise<void> {
  app.post('/webhook/evolution', async (req, reply) => {
    const parsed = opts.provider.parseWebhook(req.body);

    if (!parsed) {
      return reply.send({ ok: true, skipped: true });
    }

    await opts.queue.add('process-message', parsed, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });

    return reply.send({ ok: true, queued: true });
  });
}
