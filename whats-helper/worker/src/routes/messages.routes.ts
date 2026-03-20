// worker/src/routes/messages.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

interface SendBody {
  conversationId: string;
  content: string;
}

export async function messagesRoutes(
  app: FastifyInstance,
  opts: { whatsapp: { sendMessage: (to: string, content: string) => Promise<{ messageId: string }> } }
): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  // List messages for a conversation
  app.get('/api/conversations/:id/messages', async (req) => {
    const { id } = req.params as { id: string };
    const { rows } = await query(
      `SELECT m.*, arl.response AS ai_suggestion, arl.confidence AS ai_confidence, arl.feedback AS ai_feedback
       FROM messages m
       LEFT JOIN ai_response_log arl ON arl.message_id = m.id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [id]
    );
    return { messages: rows };
  });

  // Send message as human
  app.post('/api/messages/send', async (req) => {
    const { conversationId, content } = req.body as SendBody;

    // Get conversation to find the phone/group
    const { rows: convRows } = await query<{ contact_id: string; group_id: string | null }>(
      `SELECT contact_id, group_id FROM conversations WHERE id = $1`,
      [conversationId]
    );
    if (convRows.length === 0) throw new Error('Conversation not found');

    const conv = convRows[0];
    let to: string;
    if (conv.group_id) {
      to = conv.group_id;
    } else {
      const { rows: contactRows } = await query<{ phone: string }>(
        `SELECT phone FROM contacts WHERE id = $1`,
        [conv.contact_id]
      );
      to = contactRows[0].phone;
    }

    const { messageId } = await opts.whatsapp.sendMessage(to, content);

    await query(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
       VALUES ($1, $2, 'outbound', 'human', $3, NOW())`,
      [conversationId, messageId, content]
    );

    await query(`UPDATE conversations SET status = 'open', last_message_at = NOW() WHERE id = $1`, [conversationId]);

    return { ok: true, messageId };
  });

  // Approve AI suggestion
  app.post('/api/messages/:messageId/approve', async (req) => {
    const { messageId } = req.params as { messageId: string };
    await query(`UPDATE ai_response_log SET feedback = 'approved' WHERE message_id = $1`, [messageId]);
    return { ok: true };
  });

  // Reject AI suggestion
  app.post('/api/messages/:messageId/reject', async (req) => {
    const { messageId } = req.params as { messageId: string };
    await query(`UPDATE ai_response_log SET feedback = 'rejected' WHERE message_id = $1`, [messageId]);
    return { ok: true };
  });

  // Send AI suggestion (approve + actually send)
  app.post('/api/messages/:messageId/send-suggestion', async (req) => {
    const { messageId } = req.params as { messageId: string };

    // Get the suggestion
    const { rows: logRows } = await query<{ response: string; message_id: string }>(
      `SELECT response FROM ai_response_log WHERE message_id = $1`, [messageId]
    );
    if (logRows.length === 0) throw new Error('AI response not found');

    // Get conversation info
    const { rows: msgRows } = await query<{ conversation_id: string }>(
      `SELECT conversation_id FROM messages WHERE id = $1`, [messageId]
    );
    const conversationId = msgRows[0].conversation_id;

    const { rows: convRows } = await query<{ contact_id: string; group_id: string | null }>(
      `SELECT contact_id, group_id FROM conversations WHERE id = $1`, [conversationId]
    );
    const conv = convRows[0];

    let to: string;
    if (conv.group_id) {
      to = conv.group_id;
    } else {
      const { rows: contactRows } = await query<{ phone: string }>(
        `SELECT phone FROM contacts WHERE id = $1`, [conv.contact_id]
      );
      to = contactRows[0].phone;
    }

    // Send via WhatsApp
    const { messageId: sentId } = await opts.whatsapp.sendMessage(to, logRows[0].response);

    // Save outbound
    await query(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
       VALUES ($1, $2, 'outbound', 'ai', $3, NOW())`,
      [conversationId, sentId, logRows[0].response]
    );

    // Mark approved
    await query(`UPDATE ai_response_log SET feedback = 'approved', auto_sent = false WHERE message_id = $1`, [messageId]);
    await query(`UPDATE conversations SET status = 'open', last_message_at = NOW() WHERE id = $1`, [conversationId]);

    return { ok: true };
  });
}
