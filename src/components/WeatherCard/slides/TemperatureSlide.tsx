import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { HourlyWeather } from '../../../types';

interface Props {
  actual: HourlyWeather;
  forecast?: HourlyWeather | null;
}

interface ChartPoint {
  hour: string;
  effettiva: number;
  previsione?: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-xl text-xs"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)' }}
    >
      <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map((p: { name: string; value: number; color: string }) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{Math.round(p.value)}°C</strong>
        </p>
      ))}
    </div>
  );
}

export default function TemperatureSlide({ actual, forecast }: Props) {
  const data: ChartPoint[] = actual.time.map((t, i) => {
    const hour = t.slice(11, 16);
    const point: ChartPoint = {
      hour,
      effettiva: Math.round(actual.temperature2m[i] ?? 0),
    };
    if (forecast) {
      point.previsione = Math.round(forecast.temperature2m[i] ?? 0);
    }
    return point;
  });

  const xTicks = data.filter((_, i) => i % 3 === 0).map(d => d.hour);

  const allTemps = data.flatMap(d => [d.effettiva, d.previsione].filter((v): v is number => v != null));
  const minTemp = Math.floor(Math.min(...allTemps)) - 2;
  const maxTemp = Math.ceil(Math.max(...allTemps)) + 2;

  return (
    <div data-section="temp-slide" className="flex flex-col py-3 px-2 h-full">
      <ResponsiveContainer width="100%" height={195}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="hour"
            ticks={xTicks}
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[minTemp, maxTemp]}
            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => `${v}°`}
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
          <Line
            type="monotone"
            dataKey="effettiva"
            name="Effettiva"
            stroke="var(--accent)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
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
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
