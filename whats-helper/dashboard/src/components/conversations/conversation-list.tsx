'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ConversationItem } from './conversation-item';
import { workerFetch } from '@/lib/api';

interface ConversationListProps {
  activeId: string | null;
  onSelect: (id: string) => void;
}

const filters = [
  { key: 'all', label: 'Todas' },
  { key: 'waiting_human', label: 'Aguardando' },
  { key: 'open', label: 'IA ativa' },
  { key: 'group', label: 'Grupos' },
];

export function ConversationList({ activeId, onSelect }: ConversationListProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (filter === 'waiting_human') params.set('status', 'waiting_human');
  if (filter === 'open') params.set('status', 'open');

  const { data } = useSWR(
    `/api/conversations?${params.toString()}`,
    (url) => workerFetch<{ conversations: any[] }>(url),
    { refreshInterval: 5000 }
  );

  const conversations = data?.conversations ?? [];
  const filtered = filter === 'group'
    ? conversations.filter((c) => c.type === 'group')
    : conversations;

  const waitingCount = conversations.filter((c) => c.status === 'waiting_human').length;

  return (
    <div className="flex h-full w-[300px] flex-col border-r">
      <div className="flex flex-col gap-2 border-b p-3">
        <Input
          placeholder="Buscar conversa..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-sm"
        />
        <div className="flex gap-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] transition-colors',
                filter === f.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent'
              )}
            >
              {f.label}
              {f.key === 'waiting_human' && waitingCount > 0 && ` (${waitingCount})`}
            </button>
          ))}
        </div>
      </div>
      <ScrollArea className="flex-1">
        {filtered.map((c) => (
          <ConversationItem
            key={c.id}
            conversation={c}
            isActive={c.id === activeId}
            onClick={() => onSelect(c.id)}
          />
        ))}
        {filtered.length === 0 && (
          <p className="p-4 text-center text-sm text-muted-foreground">Nenhuma conversa encontrada</p>
        )}
      </ScrollArea>
    </div>
  );
}
