import type { WhatsAppProvider, ParsedMessage, SendResult } from './whatsapp.provider.js';

interface EvolutionConfig {
  apiUrl: string;
  apiKey: string;
  instanceName: string;
}

export class EvolutionProvider implements WhatsAppProvider {
  constructor(private config: EvolutionConfig) {}

  private async request(path: string, body: unknown): Promise<unknown> {
    const res = await fetch(
      `${this.config.apiUrl}${path}/${this.config.instanceName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.config.apiKey,
        },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      throw new Error(`Evolution API error: ${res.status} ${await res.text()}`);
    }
    return res.json();
  }

  async sendMessage(to: string, content: string): Promise<SendResult> {
    const data = (await this.request('/message/sendText', {
      number: to,
      text: content,
    })) as { key: { id: string } };
    return { messageId: data.key.id };
  }

  async sendMedia(to: string, mediaUrl: string, mediaType: string, caption?: string): Promise<SendResult> {
    const data = (await this.request('/message/sendMedia', {
      number: to,
      mediatype: mediaType,
      media: mediaUrl,
      caption,
    })) as { key: { id: string } };
    return { messageId: data.key.id };
  }

  parseWebhook(payload: unknown): ParsedMessage | null {
    const p = payload as {
      event: string;
      data: {
        key: { remoteJid: string; id: string; fromMe: boolean; participant?: string };
        pushName?: string;
        message?: { conversation?: string; extendedTextMessage?: { text?: string }; imageMessage?: { url?: string; caption?: string }; };
        messageTimestamp: number;
      };
    };

    if (p.event !== 'messages.upsert') return null;

    const { key, pushName, message, messageTimestamp } = p.data;
    const isGroup = key.remoteJid.endsWith('@g.us');
    const phone = isGroup
      ? (key.participant?.replace('@s.whatsapp.net', '') ?? '')
      : key.remoteJid.replace('@s.whatsapp.net', '');

    const content =
      message?.conversation ??
      message?.extendedTextMessage?.text ??
      message?.imageMessage?.caption ??
      null;

    return {
      messageId: key.id,
      phone,
      pushName: pushName ?? null,
      content,
      isFromMe: key.fromMe,
      isGroup,
      groupId: isGroup ? key.remoteJid : null,
      timestamp: new Date(messageTimestamp * 1000),
      mediaUrl: message?.imageMessage?.url ?? null,
      mediaType: message?.imageMessage ? 'image' : null,
    };
  }
}
