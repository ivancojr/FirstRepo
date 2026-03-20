'use client';

import { useState } from 'react';
import { ConversationList } from '@/components/conversations/conversation-list';
import { ChatView } from '@/components/conversations/chat-view';
import { ContactPanel } from '@/components/conversations/contact-panel';

export default function ConversationsPage() {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div className="flex h-full">
      {/* Conversation List */}
      <ConversationList activeId={activeId} onSelect={setActiveId} />

      {/* Chat */}
      <div className="flex-1">
        {activeId ? (
          <ChatView conversationId={activeId} />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Selecione uma conversa
          </div>
        )}
      </div>

      {/* Contact Panel */}
      {activeId && (
        <div className="hidden lg:block">
          <ContactPanel conversationId={activeId} />
        </div>
      )}
    </div>
  );
}
