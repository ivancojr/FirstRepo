import { cn } from '@/lib/utils';

interface MessageBubbleProps {
  message: {
    id: string;
    direction: string;
    sender: string;
    content: string | null;
    created_at: string;
  };
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isInbound = message.direction === 'inbound';
  const time = new Date(message.created_at).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={cn('flex', isInbound ? 'justify-start' : 'justify-end')}>
      <div
        className={cn(
          'max-w-[70%] rounded-2xl px-4 py-2',
          isInbound
            ? 'rounded-tl-none bg-muted'
            : message.sender === 'ai'
              ? 'rounded-tr-none bg-purple-500/15 border border-purple-500/30'
              : 'rounded-tr-none bg-primary/15 border border-primary/30'
        )}
      >
        {message.sender === 'ai' && (
          <span className="text-[10px] text-purple-400">🤖 IA</span>
        )}
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        <p className="mt-1 text-right text-[10px] text-muted-foreground">{time}</p>
      </div>
    </div>
  );
}
