// worker/src/index.ts
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config.js';
import { initDb, query } from './db/client.js';
import { migrate } from './db/migrate.js';
import { EvolutionProvider } from './providers/evolution.provider.js';
import { EmbeddingService } from './services/embedding.service.js';
import { AIService } from './services/ai.service.js';
import { NotificationService } from './services/notification.service.js';
import { MessageProcessor } from './processors/message.processor.js';
import { createMessageQueue, createMessageWorker } from './queues/message.queue.js';
import { webhookRoutes } from './routes/webhook.routes.js';
import { conversationsRoutes } from './routes/conversations.routes.js';
import { messagesRoutes } from './routes/messages.routes.js';
import { contactsRoutes } from './routes/contacts.routes.js';
import { knowledgeRoutes } from './routes/knowledge.routes.js';
import { metricsRoutes } from './routes/metrics.routes.js';
import { settingsRoutes } from './routes/settings.routes.js';
import { getSetting } from './services/settings.service.js';

async function waitForDb(maxRetries = 15): Promise<void> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await migrate();
      await initDb();
      return;
    } catch (err) {
      console.log(`Waiting for database... (attempt ${i + 1}/${maxRetries})`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error('Database not available after retries');
}

async function main() {
  // Database — migrate first (creates vector extension), then register pgvector types
  await waitForDb();
  console.log('Database ready');

  // Services
  const whatsapp = new EvolutionProvider({
    apiUrl: config.EVOLUTION_API_URL,
    apiKey: config.EVOLUTION_API_KEY,
    instanceName: 'whats-helper',
  });

  const embeddingService = new EmbeddingService({
    openaiApiKey: config.OPENAI_API_KEY,
  });

  const aiService = new AIService({
    apiKey: config.AI_GATEWAY_API_KEY ?? config.OPENAI_API_KEY,
    model: 'anthropic/claude-sonnet-4.6',
    embeddingService,
  });

  const notification = new NotificationService();

  const processor = new MessageProcessor({
    query,
    ai: aiService,
    embedding: embeddingService,
    whatsapp,
    notification,
    settings: { getSetting },
  });

  // Queue
  const queue = createMessageQueue();
  const worker = createMessageWorker(async (job) => {
    await processor.process(job.data as any);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message);
  });

  console.log('BullMQ worker started');

  // HTTP Server
  const app = Fastify({ logger: true });
  await app.register(cors, { origin: true });

  // Webhook (no auth — Evolution API calls this)
  app.register(webhookRoutes, { queue, provider: whatsapp });

  // Dashboard API (auth required)
  app.register(conversationsRoutes);
  app.register(messagesRoutes, { whatsapp });
  app.register(contactsRoutes);
  app.register(knowledgeRoutes, { embeddingService });
  app.register(metricsRoutes);
  app.register(settingsRoutes);

  // Health check
  app.get('/health', async () => ({ status: 'ok' }));

  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  console.log(`Worker running on port ${config.PORT}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
