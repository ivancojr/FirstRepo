'use client';

import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { workerFetch } from '@/lib/api';
import { Pencil, Trash2 } from 'lucide-react';

interface Doc {
  id: string;
  title: string;
  content: string;
  source: string;
  active: boolean;
  usage_count: number;
  updated_at: string;
}

interface DocListProps {
  onEdit: (doc: Doc) => void;
}

export function DocList({ onEdit }: DocListProps) {
  const { data, mutate } = useSWR(
    '/api/knowledge',
    (url) => workerFetch<{ docs: Doc[] }>(url),
    { refreshInterval: 30000 }
  );

  const docs = data?.docs ?? [];

  async function handleDelete(id: string) {
    if (!confirm('Excluir este documento?')) return;
    await workerFetch(`/api/knowledge/${id}`, { method: 'DELETE' });
    mutate();
  }

  async function handleToggleActive(doc: Doc) {
    await workerFetch(`/api/knowledge/${doc.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !doc.active }),
    });
    mutate();
  }

  return (
    <div className="space-y-2">
      {docs.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between rounded-lg border p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{doc.title}</span>
              <Badge variant="outline" className="text-[10px]">{doc.source}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground truncate">{doc.content.slice(0, 100)}...</p>
          </div>
          <div className="flex items-center gap-3 ml-4 flex-shrink-0">
            <button
              onClick={() => handleToggleActive(doc)}
              className={`text-xs ${doc.active ? 'text-green-500' : 'text-muted-foreground'}`}
            >
              ● {doc.active ? 'ativo' : 'inativo'}
            </button>
            <span className="text-xs text-muted-foreground">Usado {doc.usage_count}x</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(doc)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(doc.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
      {docs.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Nenhum documento. Adicione sua primeira FAQ ou manual.</p>
      )}
    </div>
  );
}
