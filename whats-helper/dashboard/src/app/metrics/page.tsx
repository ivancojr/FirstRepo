import { MetricsGrid } from '@/components/metrics/metrics-grid';

export default function MetricsPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 text-xl font-semibold">Métricas</h1>
      <MetricsGrid />
    </div>
  );
}
