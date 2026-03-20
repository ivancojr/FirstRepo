import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';

export default function KnowledgeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block"><Sidebar /></div>
      <main className="flex-1 overflow-auto p-6">{children}</main>
      <MobileNav />
    </div>
  );
}
