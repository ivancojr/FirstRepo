import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIService } from '../../src/services/ai.service.js';
import type { EmbeddingService } from '../../src/services/embedding.service.js';

describe('AIService', () => {
  let service: AIService;
  let mockEmbedding: EmbeddingService;

  beforeEach(() => {
    mockEmbedding = {
      embed: vi.fn().mockResolvedValue(Array(1536).fill(0.1)),
      searchKnowledgeDocs: vi.fn().mockResolvedValue([
        { id: '1', title: 'FAQ Prazos', content: 'Prazo é 7 dias úteis.', similarity: 0.9 },
      ]),
      searchSimilarResponses: vi.fn().mockResolvedValue([]),
      storeMessageEmbedding: vi.fn(),
      storeDocEmbedding: vi.fn(),
    } as unknown as EmbeddingService;

    service = new AIService({
      apiKey: 'test-key',
      model: 'anthropic/claude-sonnet-4.6',
      embeddingService: mockEmbedding,
    });
  });

  it('classifies a message', async () => {
    // Mock the AI Gateway call
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify({
                category: 'reclamacao',
                priority: 'high',
                intent: 'pedido atrasado',
              }),
            },
          }],
        }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await service.classify('Meu pedido não chegou!');

    expect(result.category).toBe('reclamacao');
    expect(result.priority).toBe('high');
  });

  it('generates response with context', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify({
                response: 'Olá! O prazo padrão é de 7 dias úteis.',
                confidence: 0.92,
              }),
            },
          }],
          usage: { total_tokens: 500 },
        }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await service.generateResponse({
      message: 'Qual o prazo de entrega?',
      conversationHistory: [],
      contactInfo: { name: 'João', tags: ['cliente'] },
    });

    expect(result.response).toContain('7 dias');
    expect(result.confidence).toBeGreaterThan(0.8);
  });
});
