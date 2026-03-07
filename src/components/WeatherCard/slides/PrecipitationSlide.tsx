import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import type { HourlyWeather } from '../../../types';

interface Props {
  actual: HourlyWeather;
  forecast?: HourlyWeather | null;
}

interface ChartPoint {
  hour: string;
  effettiva: number;
  previsione?: number;
  prob: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)' }}>
      <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map((p: { name: string; value: number; color: string }) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{(p.value ?? 0).toFixed(1)} mm</strong>
        </p>
      ))}
    </div>
  );
}

export default function PrecipitationSlide({ actual, forecast }: Props) {
  const data: ChartPoint[] = actual.time.map((t, i) => ({
    hour: t.slice(11, 13) + ':00',
    effettiva: Math.round((actual.precipitation[i] ?? 0) * 10) / 10,
    previsione: forecast ? Math.round((forecast.precipitation[i] ?? 0) * 10) / 10 : undefined,
    prob: Math.round(actual.precipitationProbability[i] ?? 0),
  }));

  // Show every 3 hours
  const xTicks = data.filter((_, i) => i % 3 === 0).map(d => d.hour);

  const maxPrecip = Math.max(
    ...data.map(d => Math.max(d.effettiva, d.previsione ?? 0)),
    1
  );

  return (
    <div data-section="precip-slide" className="flex flex-col py-3 px-2 h-full">
      <ResponsiveContainer width="100%" height={195}>
        <ComposedChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="hour"
            ticks={xTicks}
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            domain={[0, maxPrecip * 1.2]}
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => v > 0 ? `${v}` : ''}
            unit=" mm"
          />
          <Tooltip content={<CustomTooltip />} />
          {forecast && (
            <Legend
              verticalAlign="bottom"
              align="center"
              iconType="line"
              iconSize={12}
              wrapperStyle={{ fontSize: '10px', paddingTop: '2px', textAlign: 'center' }}
              formatter={(value) => <span style={{ color: 'var(--text-secondary)' }}>{value}</span>}
            />
          )}

          <Bar
            dataKey="effettiva"
            name="Effettiva"
            fill="var(--accent)"
            radius={[2, 2, 0, 0]}
            maxBarSize={14}
          />

          {forecast && (
            <Line
              type="monotone"
              dataKey="previsione"
              name="Previsione"
              stroke="var(--warning)"
              strokeWidth={2}
              strokeDasharray="4 2"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          )}

          <ReferenceLine y={0} stroke="var(--border)" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
