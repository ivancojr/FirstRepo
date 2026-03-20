'use client';

import { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { MessageBubble } from './message-bubble';
import { AISuggestion } from './ai-suggestion';
import { workerFetch } from '@/lib/api';

interface ChatViewProps {
  conversationId: string;
}

export function ChatView({ conversationId }: ChatViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: convData } = useSWR(
    `/api/conversations/${conversationId}`,
    (url) => workerFetch<any>(url),
    { refreshInterval: 5000 }
  );

  const { data: msgData, mutate } = useSWR(
    `/api/conversations/${conversationId}/messages`,
    (url) => workerFetch<{ messages: any[] }>(url),
    { refreshInterval: 3000 }
  );

  const messages = msgData?.messages ?? [];
  const conversation = convData;

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend() {
    if (!input.trim()) return;
    setSending(true);
    await workerFetch('/api/messages/send', {
      method: 'POST',
      body: JSON.stringify({ conversationId, content: input }),
    });
    setInput('');
    setSending(false);
    mutate();
  }

  async function handleResolve() {
    await workerFetch(`/api/conversations/${conversationId}/resolve`, { method: 'PATCH' });
    mutate();
  }

  // Find pending AI suggestion (last inbound message with ai_suggestion and no feedback)
  const pendingSuggestion = messages.findLast(
    (m: any) => m.direction === 'inbound' && m.ai_suggestion && !m.ai_feedback
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      {conversation && (
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-medium">
              {(conversation.contact_name ?? conversation.push_name ?? '?')[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium">
                {conversation.contact_name ?? conversation.push_name ?? conversation.contact_phone}
              </p>
              <p className="text-xs text-muted-foreground">{conversation.contact_phone}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {conversation.status !== 'resolved' && (
              <Button size="sm" variant="outline" onClick={handleResolve}>
                ✅ Resolver
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="flex flex-col gap-2">
          {messages.map((m: any) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* AI Suggestion */}
      {pendingSuggestion && (
        <AISuggestion
          messageId={pendingSuggestion.id}
          suggestion={pendingSuggestion.ai_suggestion}
          confidence={pendingSuggestion.ai_confidence}
          onAction={() => mutate()}
        />
      )}

      {/* Input */}
      <div className="flex gap-2 border-t p-3">
        <Input
          placeholder="Digitar mensagem..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={sending || !input.trim()}>
          Enviar
        </Button>
      </div>
    </div>
  );
}
