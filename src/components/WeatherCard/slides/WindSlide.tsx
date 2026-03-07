import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { HourlyWeather } from '../../../types';
import { getWindDirection } from '../../../utils/weather';

interface Props {
  actual: HourlyWeather;
  forecast?: HourlyWeather | null;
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
          {p.name}: <strong>{Math.round(p.value)} km/h</strong>
        </p>
      ))}
      {payload[0]?.payload?.direction != null && (
        <p style={{ color: 'var(--text-muted)' }}>Dir: {getWindDirection(payload[0].payload.direction)}</p>
      )}
    </div>
  );
}

// Renders Unicode ↑ arrows for wind direction at every 3rd data point, inside the chart
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function WindDirectionDot(dotProps: any) {
  const { cx, cy, index, payload } = dotProps;
  if (index % 3 !== 0 || cx == null || cy == null) return <g />;
  const arrowY = Math.max(cy - 14, 8);
  return (
    <text
      x={cx}
      y={arrowY}
      textAnchor="middle"
      fontSize={11}
      fill="var(--accent)"
      opacity={0.8}
      transform={`rotate(${payload.direction}, ${cx}, ${arrowY})`}
    >
      ↑
    </text>
  );
}

export default function WindSlide({ actual, forecast }: Props) {
  const data = actual.time.map((t, i) => ({
    hour: t.slice(11, 13) + ':00',
    effettiva: Math.round(actual.windSpeed10m[i] ?? 0),
    previsione: forecast ? Math.round(forecast.windSpeed10m[i] ?? 0) : undefined,
    direction: actual.windDirection10m[i] ?? 0,
  }));

  const xTicks = data.filter((_, i) => i % 3 === 0).map(d => d.hour);

  return (
    <div data-section="wind-slide" className="flex flex-col py-3 px-2 h-full">
      <ResponsiveContainer width="100%" height={195}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25} />
              <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="hour" ticks={xTicks} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} unit=" km/h" />
          <Tooltip content={<CustomTooltip />} />
          {forecast && (
            <Legend
              verticalAlign="bottom"
              align="center"
              iconType="line"
              iconSize={12}
              wrapperStyle={{ fontSize: '10px', paddingTop: '2px', textAlign: 'center' }}
              formatter={(v) => <span style={{ color: 'var(--text-secondary)' }}>{v}</span>}
            />
          )}
          {/* Actual wind speed area with direction arrows as dots */}
          <Area
            type="monotone"
            dataKey="effettiva"
            name="Effettiva"
            stroke="var(--accent)"
            strokeWidth={2.5}
            fill="url(#windGrad)"
            activeDot={{ r: 4, strokeWidth: 0 }}
            dot={WindDirectionDot}
          />
          {forecast && (
            <Line
              type="monotone"
              dataKey="previsione"
              name="Previsione"
              stroke="var(--warning)"
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
