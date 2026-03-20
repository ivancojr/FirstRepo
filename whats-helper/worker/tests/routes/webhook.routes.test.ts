import { describe, it, expect, vi, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { webhookRoutes } from '../../src/routes/webhook.routes.js';

describe('Webhook Routes', () => {
  it('enqueues a valid Evolution webhook', async () => {
    const mockQueue = { add: vi.fn().mockResolvedValue({}) };
    const mockProvider = {
      parseWebhook: vi.fn().mockReturnValue({
        messageId: 'wa-1',
        phone: '5511999991234',
        content: 'Hello',
        isFromMe: false,
        isGroup: false,
        groupId: null,
      }),
    };

    const app = Fastify();
    app.register(webhookRoutes, { queue: mockQueue as any, provider: mockProvider as any });
    await app.ready();

    const res = await app.inject({
      method: 'POST',
      url: '/webhook/evolution',
      payload: { event: 'messages.upsert', data: {} },
    });

    expect(res.statusCode).toBe(200);
    expect(mockQueue.add).toHaveBeenCalledWith('process-message', expect.objectContaining({ messageId: 'wa-1' }), expect.any(Object));
  });

  it('ignores non-message webhooks', async () => {
    const mockQueue = { add: vi.fn() };
    const mockProvider = { parseWebhook: vi.fn().mockReturnValue(null) };

    const app = Fastify();
    app.register(webhookRoutes, { queue: mockQueue as any, provider: mockProvider as any });
    await app.ready();

    const res = await app.inject({
      method: 'POST',
      url: '/webhook/evolution',
      payload: { event: 'connection.update', data: {} },
    });

    expect(res.statusCode).toBe(200);
    expect(mockQueue.add).not.toHaveBeenCalled();
  });
});
