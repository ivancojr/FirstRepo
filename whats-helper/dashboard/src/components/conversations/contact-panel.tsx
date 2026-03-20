'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { workerFetch } from '@/lib/api';

interface ContactPanelProps {
  conversationId: string;
}

export function ContactPanel({ conversationId }: ContactPanelProps) {
  const { data: conv, mutate } = useSWR(
    `/api/conversations/${conversationId}`,
    (url) => workerFetch<any>(url),
    { refreshInterval: 10000 }
  );

  const [newTag, setNewTag] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState('');

  if (!conv) return null;

  const name = conv.contact_name ?? conv.push_name ?? conv.contact_phone;
  const tags: string[] = conv.contact_tags ?? [];

  async function addTag() {
    if (!newTag.trim()) return;
    await workerFetch(`/api/contacts/${conv.contact_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ tags: [...tags, newTag.trim()] }),
    });
    setNewTag('');
    mutate();
  }

  async function saveNotes() {
    await workerFetch(`/api/contacts/${conv.contact_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
    setEditingNotes(false);
    mutate();
  }

  return (
    <ScrollArea className="h-full w-[260px] border-l p-4">
      {/* Avatar + Name */}
      <div className="mb-4 text-center">
        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl">
          {name[0]?.toUpperCase() ?? '?'}
        </div>
        <p className="font-semibold">{name}</p>
        <p className="text-xs text-muted-foreground">{conv.contact_phone}</p>
      </div>

      {/* Tags */}
      <div className="mb-4 flex flex-wrap justify-center gap-1">
        {tags.map((tag: string) => (
          <Badge key={tag} variant="secondary" className="text-xs">
            {tag}
          </Badge>
        ))}
        <div className="flex items-center gap-1">
          <Input
            placeholder="+ tag"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTag()}
            className="h-6 w-16 text-xs"
          />
        </div>
      </div>

      <Separator className="my-3" />

      {/* Info */}
      <div className="space-y-2 text-xs">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Info</p>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Primeiro contato</span>
          <span>{conv.first_seen_at ? new Date(conv.first_seen_at).toLocaleDateString('pt-BR') : '—'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Status</span>
          <span>{conv.status}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Categoria</span>
          <span>{conv.category}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Prioridade</span>
          <span>{conv.priority}</span>
        </div>
      </div>

      <Separator className="my-3" />

      {/* Notes */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase text-muted-foreground">Notas</p>
          <Button variant="ghost" size="sm" className="h-5 text-[10px]" onClick={() => { setNotes(conv.contact_notes ?? ''); setEditingNotes(!editingNotes); }}>
            {editingNotes ? 'Cancelar' : 'Editar'}
          </Button>
        </div>
        {editingNotes ? (
          <div className="space-y-1">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="text-xs" />
            <Button size="sm" className="h-6 text-xs" onClick={saveNotes}>Salvar</Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {conv.contact_notes ?? 'Nenhuma nota.'}
          </p>
        )}
      </div>
    </ScrollArea>
  );
}
