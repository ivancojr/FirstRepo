import type { EmbeddingService } from './embedding.service.js';

interface AIConfig {
  apiKey: string;
  model: string;
  embeddingService: EmbeddingService;
}

interface ClassificationResult {
  category: 'suporte' | 'vendas' | 'duvida' | 'reclamacao' | 'outro';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  intent: string;
}

interface GenerateContext {
  message: string;
  conversationHistory: { role: string; content: string }[];
  contactInfo: { name: string | null; tags: string[] };
}

interface GenerateResult {
  response: string;
  confidence: number;
  tokensUsed: number;
  docsUsed: { id: string; title: string }[];
  prompt: string;
}

export class AIService {
  constructor(private config: AIConfig) {}

  private async chat(
    systemPrompt: string,
    userMessage: string,
    model?: string
  ): Promise<{ content: string; tokensUsed: number }> {
    const res = await fetch('https://api.vercel.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: model ?? this.config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      }),
    });

    if (!res.ok) throw new Error(`AI Gateway error: ${res.status}`);
    const data = (await res.json()) as {
      choices: { message: { content: string } }[];
      usage?: { total_tokens: number };
    };
    return {
      content: data.choices[0].message.content,
      tokensUsed: data.usage?.total_tokens ?? 0,
    };
  }

  async classify(message: string): Promise<ClassificationResult> {
    const { content } = await this.chat(
      `You are a message classifier for a Brazilian business. Classify the customer message.
Return JSON: { "category": "suporte"|"vendas"|"duvida"|"reclamacao"|"outro", "priority": "low"|"normal"|"high"|"urgent", "intent": "short description" }
Consider: reclamações and urgency words = high/urgent. Simple questions = low/normal.`,
      message,
      'anthropic/claude-haiku-4-5' // fast + cheap for classification
    );
    return JSON.parse(content) as ClassificationResult;
  }

  async generateResponse(ctx: GenerateContext): Promise<GenerateResult> {
    const embedding = await this.config.embeddingService.embed(ctx.message);

    const [docs, pastResponses] = await Promise.all([
      this.config.embeddingService.searchKnowledgeDocs(embedding, 5),
      this.config.embeddingService.searchSimilarResponses(embedding, 3),
    ]);

    const docsContext = docs
      .map((d) => `[${d.title}] (relevância: ${(d.similarity * 100).toFixed(0)}%)\n${d.content}`)
      .join('\n\n');

    const pastContext = pastResponses
      .map((r) => `Resposta aprovada anterior (relevância: ${(r.similarity * 100).toFixed(0)}%):\n${r.response}`)
      .join('\n\n');

    const historyText = ctx.conversationHistory
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const systemPrompt = `Você é um assistente de suporte de uma empresa brasileira. Responda de forma profissional, amigável e útil em português brasileiro.

DOCUMENTOS DE REFERÊNCIA:
${docsContext || 'Nenhum documento relevante encontrado.'}

RESPOSTAS ANTERIORES APROVADAS:
${pastContext || 'Nenhuma resposta anterior encontrada.'}

INFORMAÇÕES DO CONTATO:
- Nome: ${ctx.contactInfo.name ?? 'Desconhecido'}
- Tags: ${ctx.contactInfo.tags.join(', ') || 'Nenhuma'}

REGRAS:
- Use as informações dos documentos para responder. NÃO invente informações.
- Se não tiver certeza, diga que vai verificar e retornar.
- Retorne JSON: { "response": "sua resposta", "confidence": 0.0-1.0 }
- confidence: 0.9+ = muito seguro (info exata nos docs), 0.7-0.9 = razoável, <0.7 = inseguro`;

    const userMessage = historyText
      ? `Histórico:\n${historyText}\n\nNova mensagem: ${ctx.message}`
      : ctx.message;

    const prompt = `${systemPrompt}\n\n---\n\n${userMessage}`;
    const { content, tokensUsed } = await this.chat(systemPrompt, userMessage);
    const parsed = JSON.parse(content) as { response: string; confidence: number };

    return {
      response: parsed.response,
      confidence: parsed.confidence,
      tokensUsed,
      docsUsed: docs.map((d) => ({ id: d.id, title: d.title })),
      prompt,
    };
  }
}
