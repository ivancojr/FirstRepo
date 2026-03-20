import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EvolutionProvider } from '../../src/providers/evolution.provider.js';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('EvolutionProvider', () => {
  let provider: EvolutionProvider;

  beforeEach(() => {
    mockFetch.mockReset();
    provider = new EvolutionProvider({
      apiUrl: 'http://localhost:8080',
      apiKey: 'test-key',
      instanceName: 'test',
    });
  });

  it('sends a text message', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ key: { id: 'msg-123' } }),
    });

    const result = await provider.sendMessage('5511999991234', 'Hello!');

    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:8080/message/sendText/test',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          number: '5511999991234',
          text: 'Hello!',
        }),
      })
    );
    expect(result.messageId).toBe('msg-123');
  });

  it('parses inbound webhook payload', () => {
    const payload = {
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999991234@s.whatsapp.net', id: 'wa-msg-1', fromMe: false },
        pushName: 'João',
        message: { conversation: 'Oi, preciso de ajuda' },
        messageTimestamp: 1710000000,
      },
    };

    const parsed = provider.parseWebhook(payload);

    expect(parsed).toEqual({
      messageId: 'wa-msg-1',
      phone: '5511999991234',
      pushName: 'João',
      content: 'Oi, preciso de ajuda',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: expect.any(Date),
      mediaUrl: null,
      mediaType: null,
    });
  });

  it('detects group messages', () => {
    const payload = {
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '120363001234@g.us', id: 'wa-msg-2', fromMe: false, participant: '5511999991234@s.whatsapp.net' },
        pushName: 'Maria',
        message: { conversation: 'Pergunta no grupo' },
        messageTimestamp: 1710000000,
      },
    };

    const parsed = provider.parseWebhook(payload);

    expect(parsed?.isGroup).toBe(true);
    expect(parsed?.groupId).toBe('120363001234@g.us');
    expect(parsed?.phone).toBe('5511999991234');
  });
});
