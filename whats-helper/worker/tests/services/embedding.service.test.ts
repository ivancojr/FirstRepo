import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmbeddingService } from '../../src/services/embedding.service.js';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('EmbeddingService', () => {
  let service: EmbeddingService;

  beforeEach(() => {
    mockFetch.mockReset();
    service = new EmbeddingService({ openaiApiKey: 'test-key' });
  });

  it('generates embedding for text', async () => {
    const fakeEmbedding = Array(1536).fill(0.1);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        data: [{ embedding: fakeEmbedding }],
        usage: { total_tokens: 10 },
      }),
    });

    const result = await service.embed('Hello world');

    expect(result).toHaveLength(1536);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/embeddings',
      expect.objectContaining({ method: 'POST' })
    );
  });
});
