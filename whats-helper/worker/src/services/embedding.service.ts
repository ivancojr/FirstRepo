import { query } from '../db/client.js';

interface EmbeddingConfig {
  openaiApiKey: string;
  model?: string;
}

export class EmbeddingService {
  private model: string;

  constructor(private config: EmbeddingConfig) {
    this.model = config.model ?? 'text-embedding-3-small';
  }

  async embed(text: string): Promise<number[]> {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.openaiApiKey}`,
      },
      body: JSON.stringify({ input: text, model: this.model }),
    });

    if (!res.ok) throw new Error(`OpenAI embedding error: ${res.status}`);
    const data = (await res.json()) as {
      data: { embedding: number[] }[];
    };
    return data.data[0].embedding;
  }

  async searchKnowledgeDocs(
    embedding: number[],
    limit = 5
  ): Promise<{ id: string; title: string; content: string; similarity: number }[]> {
    const vec = `[${embedding.join(',')}]`;
    const { rows } = await query<{
      id: string;
      title: string;
      content: string;
      similarity: number;
    }>(
      `SELECT id, title, content, 1 - (embedding <=> $1::vector) AS similarity
       FROM knowledge_docs
       WHERE active = true AND embedding IS NOT NULL
       ORDER BY embedding <=> $1::vector
       LIMIT $2`,
      [vec, limit]
    );
    return rows;
  }

  async searchSimilarResponses(
    embedding: number[],
    limit = 3
  ): Promise<{ response: string; similarity: number }[]> {
    const vec = `[${embedding.join(',')}]`;
    const { rows } = await query<{ response: string; similarity: number }>(
      `SELECT arl.response, 1 - (m.embedding <=> $1::vector) AS similarity
       FROM messages m
       JOIN ai_response_log arl ON arl.message_id = m.id
       WHERE arl.feedback = 'approved' AND m.embedding IS NOT NULL
       ORDER BY m.embedding <=> $1::vector
       LIMIT $2`,
      [vec, limit]
    );
    return rows;
  }

  async storeMessageEmbedding(messageId: string, embedding: number[]): Promise<void> {
    const vec = `[${embedding.join(',')}]`;
    await query('UPDATE messages SET embedding = $1::vector WHERE id = $2', [vec, messageId]);
  }

  async storeDocEmbedding(docId: string, embedding: number[]): Promise<void> {
    const vec = `[${embedding.join(',')}]`;
    await query('UPDATE knowledge_docs SET embedding = $1::vector WHERE id = $2', [vec, docId]);
  }
}
