'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { workerFetch } from '@/lib/api';

interface Doc {
  id: string;
  title: string;
  content: string;
  source: string;
}

interface DocEditorProps {
  doc: Doc | null; // null = create new
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function DocEditor({ doc, open, onClose, onSaved }: DocEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [source, setSource] = useState('faq');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (doc) {
      setTitle(doc.title);
      setContent(doc.content);
      setSource(doc.source);
    } else {
      setTitle('');
      setContent('');
      setSource('faq');
    }
  }, [doc, open]);

  async function handleSave() {
    setSaving(true);
    if (doc) {
      await workerFetch(`/api/knowledge/${doc.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content, source }),
      });
    } else {
      await workerFetch('/api/knowledge', {
        method: 'POST',
        body: JSON.stringify({ title, content, source }),
      });
    }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{doc ? 'Editar Documento' : 'Novo Documento'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex gap-2">
            {['faq', 'manual', 'catálogo', 'outro'].map((s) => (
              <button
                key={s}
                onClick={() => setSource(s)}
                className={`rounded-full px-3 py-1 text-xs ${source === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                {s}
              </button>
            ))}
          </div>
          <Textarea
            placeholder="Conteúdo do documento (FAQ, instruções, informações de produto...)"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !title.trim() || !content.trim()}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
