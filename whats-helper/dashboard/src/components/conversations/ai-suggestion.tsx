'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { workerFetch } from '@/lib/api';

interface AISuggestionProps {
  messageId: string;
  suggestion: string;
  confidence: number;
  onAction: () => void;
}

export function AISuggestion({ messageId, suggestion, confidence, onAction }: AISuggestionProps) {
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState(suggestion);
  const [loading, setLoading] = useState(false);

  const confidenceColor = confidence >= 0.8 ? 'text-green-500' : confidence >= 0.6 ? 'text-yellow-500' : 'text-red-500';

  async function handleSend() {
    setLoading(true);
    await workerFetch(`/api/messages/${messageId}/send-suggestion`, { method: 'POST' });
    setLoading(false);
    onAction();
  }

  async function handleReject() {
    await workerFetch(`/api/messages/${messageId}/reject`, { method: 'POST' });
    onAction();
  }

  return (
    <div className="mx-4 my-2 rounded-xl border border-dashed border-purple-500/40 bg-purple-500/5 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-purple-400">🤖 Sugestão da IA</span>
        <Badge variant="outline" className={confidenceColor}>
          confiança: {Math.round(confidence * 100)}%
        </Badge>
      </div>

      {editing ? (
        <Textarea
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
          className="mb-2 text-sm"
          rows={3}
        />
      ) : (
        <p className="mb-3 text-sm leading-relaxed">{suggestion}</p>
      )}

      <div className="flex gap-2">
        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={handleSend} disabled={loading}>
          ✅ Enviar
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
          ✏️ {editing ? 'Cancelar' : 'Editar'}
        </Button>
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={handleReject}>
          ✕ Descartar
        </Button>
      </div>
    </div>
  );
}
