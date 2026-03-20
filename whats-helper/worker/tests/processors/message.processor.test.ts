import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MessageProcessor } from '../../src/processors/message.processor.js';

describe('MessageProcessor', () => {
  let processor: MessageProcessor;
  let mockDeps: any;

  beforeEach(() => {
    mockDeps = {
      query: vi.fn().mockImplementation((sql: string) => {
        // Mock DB responses for upsert contact, create conversation, save message, etc.
        if (sql.includes('INSERT INTO contacts')) return { rows: [{ id: 'c1', name: 'Test', tags: [] }] };
        if (sql.includes('SELECT id FROM conversations')) return { rows: [] }; // no existing conversation
        if (sql.includes('INSERT INTO conversations')) return { rows: [{ id: 'conv1' }] };
        if (sql.includes('INSERT INTO messages') && sql.includes('RETURNING')) return { rows: [{ id: 'msg1' }] };
        if (sql.includes('SELECT sender, content FROM messages')) return { rows: [] }; // no history
        return { rows: [] };
      }),
      ai: {
        classify: vi.fn().mockResolvedValue({
          category: 'suporte',
          priority: 'normal',
          intent: 'prazo de entrega',
        }),
        generateResponse: vi.fn().mockResolvedValue({
          response: 'O prazo é de 7 dias úteis.',
          confidence: 0.92,
          tokensUsed: 500,
          docsUsed: [{ id: '1', title: 'FAQ Prazos' }],
          prompt: 'system prompt...',
        }),
      },
      embedding: {
        embed: vi.fn().mockResolvedValue(Array(1536).fill(0.1)),
        storeMessageEmbedding: vi.fn(),
      },
      whatsapp: {
        sendMessage: vi.fn().mockResolvedValue({ messageId: 'sent-1' }),
      },
      notification: {
        notify: vi.fn(),
      },
      settings: {
        getSetting: vi.fn().mockImplementation((key: string) => {
          if (key === 'ai_auto_reply_threshold') return Promise.resolve(0.85);
          if (key === 'group_reply_mode') return Promise.resolve('mention_only');
          return Promise.resolve(null);
        }),
      },
    };

    processor = new MessageProcessor(mockDeps);
  });

  it('auto-sends when confidence is above threshold', async () => {
    const result = await processor.process({
      messageId: 'wa-1',
      phone: '5511999991234',
      pushName: 'João',
      content: 'Qual o prazo de entrega?',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(mockDeps.whatsapp.sendMessage).toHaveBeenCalled();
    expect(mockDeps.notification.notify).not.toHaveBeenCalled();
    expect(result.autoSent).toBe(true);
  });

  it('escalates when confidence is below threshold', async () => {
    mockDeps.ai.generateResponse.mockResolvedValueOnce({
      response: 'Vou verificar para você.',
      confidence: 0.5,
      tokensUsed: 400,
      docsUsed: [],
      prompt: 'system prompt...',
    });

    const result = await processor.process({
      messageId: 'wa-2',
      phone: '5511999995678',
      pushName: 'Maria',
      content: 'Quero cancelar e pedir reembolso',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(mockDeps.whatsapp.sendMessage).not.toHaveBeenCalled();
    expect(mockDeps.notification.notify).toHaveBeenCalled();
    expect(result.autoSent).toBe(false);
  });

  it('skips own messages', async () => {
    const result = await processor.process({
      messageId: 'wa-3',
      phone: '5511999991234',
      pushName: 'Bot',
      content: 'Sent by us',
      isFromMe: true,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(result.skipped).toBe(true);
    expect(mockDeps.ai.classify).not.toHaveBeenCalled();
  });
});
