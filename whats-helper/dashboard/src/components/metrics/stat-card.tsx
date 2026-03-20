import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  label: string;
  value: string | number;
  color?: 'green' | 'red' | 'blue' | 'purple';
}

const colorMap: Record<NonNullable<StatCardProps['color']>, string> = {
  green: 'text-green-500',
  red: 'text-red-500',
  blue: 'text-blue-500',
  purple: 'text-purple-500',
};

export function StatCard({ label, value, color = 'blue' }: StatCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-1 text-4xl font-bold tabular-nums ${colorMap[color]}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
