import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortDate } from '@/lib/dates';
import { formatWeight } from '@/lib/format';
import { metricUnit, type ProgressMetric, type ProgressPoint } from '@/lib/progressSeries';
import { strings } from '@/lib/strings';
import { toDisplayWeight, type WeightUnit } from '@/lib/units';

interface ProgressChartProps {
  points: readonly ProgressPoint[];
  metric: ProgressMetric;
  /** Unit of the weight metrics; reps and seconds need no conversion. */
  unit: WeightUnit;
}

/**
 * Line chart of one metric per session. Loaded lazily (React.lazy) so Recharts
 * is only downloaded when the progress detail is opened.
 */
export default function ProgressChart({ points, metric, unit }: ProgressChartProps) {
  const kind = metricUnit(metric);
  const suffix = kind === 'weight' ? unit : strings.progress.metricUnits[kind];
  const data = points.map((point) => ({
    performedAt: point.performedAt,
    value: kind === 'weight' ? toDisplayWeight(point[metric], unit) : point[metric],
  }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart
        data={data}
        accessibilityLayer={false}
        margin={{ top: 8, right: 12, bottom: 0, left: -8 }}
      >
        <CartesianGrid stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="performedAt"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(value: number) => formatShortDate(value)}
          stroke="#64748b"
          tick={{ fontSize: 12 }}
          minTickGap={24}
        />
        <YAxis
          stroke="#64748b"
          tick={{ fontSize: 12 }}
          width={48}
          domain={['auto', 'auto']}
          tickFormatter={(value: number) => formatWeight(value)}
        />
        <Tooltip
          contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }}
          labelStyle={{ color: '#94a3b8' }}
          itemStyle={{ color: '#34d399' }}
          labelFormatter={(value) => formatShortDate(Number(value))}
          formatter={(value) => [`${formatWeight(Number(value))} ${suffix}`, '']}
          separator=""
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#34d399"
          strokeWidth={2.5}
          dot={{ r: 3, fill: '#34d399' }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
