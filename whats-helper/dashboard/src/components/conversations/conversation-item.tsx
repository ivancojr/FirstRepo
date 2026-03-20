import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ConversationItemProps {
  conversation: {
    id: string;
    contact_name: string | null;
    push_name: string | null;
    contact_phone: string;
    type: string;
    category: string;
    status: string;
    priority: string;
    last_message: string | null;
    last_message_at: string;
    group_id: string | null;
  };
  isActive: boolean;
  onClick: () => void;
}

const statusColors: Record<string, string> = {
  waiting_human: 'bg-destructive/20 text-destructive',
  open: 'bg-green-500/20 text-green-500',
  resolved: 'bg-muted text-muted-foreground',
};

const categoryColors: Record<string, string> = {
  reclamacao: 'bg-destructive/20 text-destructive',
  vendas: 'bg-blue-500/20 text-blue-500',
  suporte: 'bg-yellow-500/20 text-yellow-500',
  duvida: 'bg-purple-500/20 text-purple-500',
  outro: 'bg-muted text-muted-foreground',
};

export function ConversationItem({ conversation, isActive, onClick }: ConversationItemProps) {
  const name = conversation.contact_name ?? conversation.push_name ?? conversation.contact_phone;
  const isGroup = conversation.type === 'group';
  const initial = isGroup ? '👥' : (name[0] ?? '?').toUpperCase();

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full gap-3 p-3 text-left transition-colors hover:bg-accent/50',
        isActive && 'bg-accent border-l-2 border-primary',
      )}
    >
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-muted text-sm">
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <span className="truncate text-sm font-medium">{isGroup ? `Grupo: ${name}` : name}</span>
          <span className="flex-shrink-0 text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: false, locale: ptBR })}
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">{conversation.last_message ?? '...'}</p>
        <div className="mt-1 flex gap-1">
          <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0', statusColors[conversation.status])}>
            {conversation.status === 'waiting_human' ? 'aguardando' : conversation.status}
          </Badge>
          <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0', categoryColors[conversation.category])}>
            {conversation.category}
          </Badge>
        </div>
      </div>
    </button>
  );
}
