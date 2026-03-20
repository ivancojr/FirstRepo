'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { workerFetch } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Search } from 'lucide-react';

interface Contact {
  id: string;
  name: string;
  phone: string;
  tags: string[];
  notes: string;
  last_message_at: string | null;
}

export default function ContactsPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Contact | null>(null);
  const [editName, setEditName] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, mutate } = useSWR(
    '/api/contacts',
    (url) => workerFetch<{ contacts: Contact[] }>(url),
    { refreshInterval: 60000 }
  );

  const contacts = data?.contacts ?? [];

  const filtered = contacts.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  function openEdit(contact: Contact) {
    setSelected(contact);
    setEditName(contact.name);
    setEditTags(contact.tags.join(', '));
    setEditNotes(contact.notes ?? '');
  }

  function closeEdit() {
    setSelected(null);
  }

  async function handleSave() {
    if (!selected) return;
    setSaving(true);
    await workerFetch(`/api/contacts/${selected.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: editName,
        tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
        notes: editNotes,
      }),
    });
    setSaving(false);
    mutate();
    closeEdit();
  }

  function formatDate(iso: string | null) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Contatos</h1>
        <span className="text-sm text-muted-foreground">{filtered.length} contato(s)</span>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Buscar por nome, telefone ou tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        {filtered.map((contact) => (
          <button
            key={contact.id}
            onClick={() => openEdit(contact)}
            className="flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{contact.name}</span>
                {contact.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
                ))}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground font-mono">{contact.phone}</p>
            </div>
            <span className="ml-4 flex-shrink-0 text-xs text-muted-foreground">
              {formatDate(contact.last_message_at)}
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhum contato encontrado.</p>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && closeEdit()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Contato</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Nome</label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Tags (separadas por vírgula)</label>
              <Input
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="cliente, vip, suporte"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Notas</label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                rows={4}
                placeholder="Informações adicionais sobre o contato..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeEdit}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving || !editName.trim()}>
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
