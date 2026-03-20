import type { ParsedMessage } from '../providers/whatsapp.provider.js';
import type pg from 'pg';

type QueryFn = <T extends pg.QueryResultRow>(text: string, params?: unknown[]) => Promise<pg.QueryResult<T>>;

interface ProcessorDeps {
  query: QueryFn;
  ai: {
    classify: (msg: string) => Promise<{ category: string; priority: string; intent: string }>;
    generateResponse: (ctx: any) => Promise<{
      response: string; confidence: number; tokensUsed: number;
      docsUsed: { id: string; title: string }[]; prompt: string;
    }>;
  };
  embedding: {
    embed: (text: string) => Promise<number[]>;
    storeMessageEmbedding: (id: string, embedding: number[]) => Promise<void>;
  };
  whatsapp: {
    sendMessage: (to: string, content: string) => Promise<{ messageId: string }>;
  };
  notification: {
    notify: (n: any) => Promise<void>;
  };
  settings: {
    getSetting: <T>(key: string) => Promise<T | null>;
  };
}

interface ProcessResult {
  skipped?: boolean;
  autoSent?: boolean;
  conversationId?: string;
  messageId?: string;
}

export class MessageProcessor {
  constructor(private deps: ProcessorDeps) {}

  async process(msg: ParsedMessage): Promise<ProcessResult> {
    // Skip own messages
    if (msg.isFromMe) {
      return { skipped: true };
    }

    // Skip empty messages
    if (!msg.content?.trim()) {
      return { skipped: true };
    }

    // Check group reply mode
    if (msg.isGroup) {
      const mode = await this.deps.settings.getSetting<string>('group_reply_mode');
      if (mode === 'mention_only') {
        // Only respond if bot is mentioned by name or number
        const botKeywords = ['@bot', '@suporte', '@atendimento'];
        const contentLower = (msg.content ?? '').toLowerCase();
        const isMentioned = botKeywords.some((kw) => contentLower.includes(kw));
        if (!isMentioned) return { skipped: true };
      } else if (mode === 'questions') {
        // Only respond to messages that look like questions
        const content = (msg.content ?? '').trim();
        const isQuestion = content.endsWith('?') || /^(como|qual|quando|onde|por ?que|quanto|quem|cadê|tem |pode |dá pra)/i.test(content);
        if (!isQuestion) return { skipped: true };
      }
      // mode === 'all' → process everything
    }

    // 1. Upsert contact
    const contact = await this.upsertContact(msg);

    // 2. Get or create conversation
    const conversation = await this.getOrCreateConversation(contact.id, msg);

    // 3. Save message
    const savedMsg = await this.saveMessage(conversation.id, msg);

    // 4. Generate embedding for inbound message
    const embedding = await this.deps.embedding.embed(msg.content);
    await this.deps.embedding.storeMessageEmbedding(savedMsg.id, embedding);

    // 5. Classify
    const classification = await this.deps.ai.classify(msg.content);
    await this.deps.query(
      `UPDATE conversations SET category = $1, priority = $2 WHERE id = $3`,
      [classification.category, classification.priority, conversation.id]
    );

    // 6. Get conversation history
    const { rows: history } = await this.deps.query<{ sender: string; content: string }>(
      `SELECT sender, content FROM messages
       WHERE conversation_id = $1 AND content IS NOT NULL
       ORDER BY created_at DESC LIMIT 10`,
      [conversation.id]
    );
    const conversationHistory = history.reverse().map((h) => ({
      role: h.sender === 'customer' ? 'user' : 'assistant',
      content: h.content,
    }));

    // 7. Generate AI response
    const aiResult = await this.deps.ai.generateResponse({
      message: msg.content,
      conversationHistory,
      contactInfo: { name: contact.name ?? msg.pushName, tags: contact.tags ?? [] },
    });

    // 8. Get threshold
    const threshold =
      (await this.deps.settings.getSetting<number>('ai_auto_reply_threshold')) ?? 0.85;

    // 9. Estimate cost (rough: $0.003 per 1K tokens for sonnet)
    const costCents = Math.round((aiResult.tokensUsed / 1000) * 0.3);

    // 10. Log AI response
    const autoSent = aiResult.confidence >= threshold;
    await this.deps.query(
      `INSERT INTO ai_response_log
       (message_id, prompt, response, confidence, auto_sent, model, tokens_used, cost_cents)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        savedMsg.id,
        aiResult.prompt,
        aiResult.response,
        aiResult.confidence,
        autoSent,
        'anthropic/claude-sonnet-4.6',
        aiResult.tokensUsed,
        costCents,
      ]
    );

    // 11. Decision: auto-send or escalate
    if (autoSent) {
      const sendTo = msg.isGroup ? msg.groupId! : msg.phone;
      const { messageId: sentMsgId } = await this.deps.whatsapp.sendMessage(sendTo, aiResult.response);

      // Save outbound message
      await this.deps.query(
        `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
         VALUES ($1, $2, 'outbound', 'ai', $3, NOW())`,
        [conversation.id, sentMsgId, aiResult.response]
      );

      await this.deps.query(
        `UPDATE conversations SET ai_confidence = $1, last_message_at = NOW() WHERE id = $2`,
        [aiResult.confidence, conversation.id]
      );
    } else {
      // Escalate
      await this.deps.query(
        `UPDATE conversations SET status = 'waiting_human', ai_confidence = $1 WHERE id = $2`,
        [aiResult.confidence, conversation.id]
      );

      await this.deps.notification.notify({
        type: 'escalation',
        conversationId: conversation.id,
        contactName: contact.name ?? msg.pushName ?? msg.phone,
        message: msg.content,
        suggestedResponse: aiResult.response,
        confidence: aiResult.confidence,
      });
    }

    return { autoSent, conversationId: conversation.id, messageId: savedMsg.id };
  }

  private async upsertContact(msg: ParsedMessage) {
    const { rows } = await this.deps.query<{ id: string; name: string | null; tags: string[] }>(
      `INSERT INTO contacts (phone, push_name, last_message_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (phone) DO UPDATE SET push_name = COALESCE($2, contacts.push_name), last_message_at = NOW()
       RETURNING id, name, tags`,
      [msg.phone, msg.pushName]
    );
    return rows[0];
  }

  private async getOrCreateConversation(contactId: string, msg: ParsedMessage) {
    // Find existing open conversation
    const { rows: existing } = await this.deps.query<{ id: string }>(
      `SELECT id FROM conversations
       WHERE contact_id = $1 AND status != 'resolved'
       ${msg.isGroup ? 'AND group_id = $2' : 'AND group_id IS NULL'}
       ORDER BY created_at DESC LIMIT 1`,
      msg.isGroup ? [contactId, msg.groupId] : [contactId]
    );

    if (existing.length > 0) {
      await this.deps.query(`UPDATE conversations SET last_message_at = NOW() WHERE id = $1`, [existing[0].id]);
      return existing[0];
    }

    const { rows: created } = await this.deps.query<{ id: string }>(
      `INSERT INTO conversations (contact_id, group_id, type, last_message_at)
       VALUES ($1, $2, $3, NOW()) RETURNING id`,
      [contactId, msg.groupId, msg.isGroup ? 'group' : 'direct']
    );
    return created[0];
  }

  private async saveMessage(conversationId: string, msg: ParsedMessage) {
    const { rows } = await this.deps.query<{ id: string }>(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, media_url, media_type, created_at)
       VALUES ($1, $2, 'inbound', 'customer', $3, $4, $5, $6) RETURNING id`,
      [conversationId, msg.messageId, msg.content, msg.mediaUrl, msg.mediaType, msg.timestamp]
    );
    return rows[0];
  }
}
