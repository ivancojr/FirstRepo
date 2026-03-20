
interface Notification {
  type: 'escalation';
  conversationId: string;
  contactName: string;
  message: string;
  suggestedResponse: string;
  confidence: number;
}

export class NotificationService {
  private webhookUrl: string | null;

  constructor(webhookUrl?: string) {
    this.webhookUrl = webhookUrl ?? null;
  }

  async notify(notification: Notification): Promise<void> {
    console.log(`[NOTIFICATION] ${notification.type}: ${notification.contactName} — confidence ${notification.confidence}`);

    if (this.webhookUrl) {
      try {
        await fetch(this.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notification),
        });
      } catch (err) {
        console.error('[NOTIFICATION] Webhook failed:', err);
      }
    }
  }
}
