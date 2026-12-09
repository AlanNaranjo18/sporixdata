import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScorePoint } from '@/domain/reports/progression';

/** Evolución del marcador de un set (Recharts; docs/03 §6). */
export function ScoreChart({
  points,
  team,
  opponent,
}: {
  points: ScorePoint[];
  team: string;
  opponent: string;
}) {
  const data = [{ index: 0, us: 0, them: 0 }, ...points];
  return (
    <ResponsiveContainer width="100%" height={200} initialDimension={{ width: 600, height: 200 }}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="index" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={(i) => `Rally ${String(i)}`} />
        <Legend />
        <Line
          type="stepAfter"
          dataKey="us"
          name={team}
          stroke="#1f7fe0"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          type="stepAfter"
          dataKey="them"
          name={opponent}
          stroke="#dc2626"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
