'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MessageSquare, Users, BookOpen, BarChart3, Settings } from 'lucide-react';

const navItems = [
  { href: '/conversations', icon: MessageSquare, label: 'Conversas' },
  { href: '/contacts', icon: Users, label: 'Contatos' },
  { href: '/knowledge', icon: BookOpen, label: 'Base' },
  { href: '/metrics', icon: BarChart3, label: 'Métricas' },
  { href: '/settings', icon: Settings, label: 'Config' },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-14 items-center justify-around border-t bg-background md:hidden">
      {navItems.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5 text-xs',
              isActive ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
