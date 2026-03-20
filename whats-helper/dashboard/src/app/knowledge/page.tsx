'use client';

import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { Button } from '@/components/ui/button';
import { DocList } from '@/components/knowledge/doc-list';
import { DocEditor } from '@/components/knowledge/doc-editor';
import { Plus } from 'lucide-react';

export default function KnowledgePage() {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<any>(null);
  const { mutate } = useSWRConfig();

  function handleEdit(doc: any) {
    setEditingDoc(doc);
    setEditorOpen(true);
  }

  function handleNew() {
    setEditingDoc(null);
    setEditorOpen(true);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Base de Conhecimento</h1>
        <Button onClick={handleNew}><Plus className="mr-1 h-4 w-4" /> Novo Documento</Button>
      </div>
      <DocList onEdit={handleEdit} />
      <DocEditor
        doc={editingDoc}
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSaved={() => mutate('/api/knowledge')}
      />
    </div>
  );
}
