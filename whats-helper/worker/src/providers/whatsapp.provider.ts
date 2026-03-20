export interface ParsedMessage {
  messageId: string;
  phone: string;
  pushName: string | null;
  content: string | null;
  isFromMe: boolean;
  isGroup: boolean;
  groupId: string | null;
  timestamp: Date;
  mediaUrl: string | null;
  mediaType: string | null;
}

export interface SendResult {
  messageId: string;
}

export interface WhatsAppProvider {
  sendMessage(to: string, content: string): Promise<SendResult>;
  sendMedia(to: string, mediaUrl: string, mediaType: string, caption?: string): Promise<SendResult>;
  parseWebhook(payload: unknown): ParsedMessage | null;
}
