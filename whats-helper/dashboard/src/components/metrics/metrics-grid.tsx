'use client';

import useSWR from 'swr';
import { workerFetch } from '@/lib/api';
import { StatCard } from './stat-card';

interface Metrics {
  openConversations: number;
  waitingHuman: number;
  totalMessagesToday: number;
  aiResolvedToday: number;
  aiResolvedPercent: number;
  costTodayCents: number;
}

export function MetricsGrid() {
  const { data, isLoading } = useSWR(
    '/api/metrics',
    (url) => workerFetch<Metrics>(url),
    { refreshInterval: 30000 }
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const costUsd = (data.costTodayCents / 100).toFixed(2);

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label="Conversas Abertas" value={data.openConversations} color="green" />
      <StatCard label="Aguardando Humano" value={data.waitingHuman} color="red" />
      <StatCard label="IA Resolveu (%)" value={`${data.aiResolvedPercent}%`} color="blue" />
      <StatCard label="Custo Hoje (USD)" value={`$${costUsd}`} color="purple" />
    </div>
  );
}
