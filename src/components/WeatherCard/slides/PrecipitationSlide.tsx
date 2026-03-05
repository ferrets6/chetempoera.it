import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import type { HourlyWeather } from '../../../types';

interface Props {
  actual: HourlyWeather;
  forecast?: HourlyWeather | null;
}

/** Determine bar fill color from WMO weather code */
function precipColor(code: number): string {
  if (code >= 70 && code <= 79) return '#93c5fd'; // snow → light blue
  if (code >= 85 && code <= 86) return '#bfdbfe'; // snow showers → lighter blue
  if (code >= 95 && code <= 99) return '#7c3aed'; // thunderstorm → purple
  return '#3b82f6';                                 // rain → blue
}

interface ChartPoint {
  hour: string;
  effettiva: number;
  previsione?: number;
  color: string;
  prob: number;
}

// Period background bands (custom rendering via ReferenceLine is complex;
// we'll use icon labels on the X axis instead)
const PERIOD_ICONS: Record<number, string> = { 0: '🌙', 6: '🌅', 12: '☀️', 18: '🌆', 21: '🌃' };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)' }}>
      <p className="font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map((p: { name: string; value: number; color: string }) => (
        p.value > 0 && (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: <strong>{p.value.toFixed(1)} mm</strong>
          </p>
        )
      ))}
      {payload[0]?.payload?.prob != null && (
        <p style={{ color: 'var(--text-muted)' }}>Prob: {payload[0].payload.prob}%</p>
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomXTick({ x, y, payload }: any) {
  const h = parseInt(payload.value);
  const icon = PERIOD_ICONS[h];
  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fontSize={10} fill="var(--text-muted)">{payload.value}</text>
      {icon && <text x={0} y={0} dy={24} textAnchor="middle" fontSize={12}>{icon}</text>}
    </g>
  );
}

export default function PrecipitationSlide({ actual, forecast }: Props) {
  const data: ChartPoint[] = actual.time.map((t, i) => ({
    hour: t.slice(11, 13) + ':00',
    effettiva: Math.round((actual.precipitation[i] ?? 0) * 10) / 10,
    previsione: forecast ? Math.round((forecast.precipitation[i] ?? 0) * 10) / 10 : undefined,
    color: precipColor(actual.weatherCode[i] ?? 0),
    prob: Math.round(actual.precipitationProbability[i] ?? 0),
  }));

  // Show every 3 hours
  const xTicks = data.filter((_, i) => i % 3 === 0).map(d => d.hour);

  const maxPrecip = Math.max(
    ...data.map(d => Math.max(d.effettiva, d.previsione ?? 0)),
    1
  );

  const totalActual = data.reduce((s, d) => s + d.effettiva, 0);
  const totalForecast = forecast ? data.reduce((s, d) => s + (d.previsione ?? 0), 0) : null;

  return (
    <div className="flex flex-col gap-3 py-3 px-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-center" style={{ color: 'var(--text-muted)' }}>
        Precipitazioni nelle 24 ore
      </h3>

      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 28 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="hour"
            ticks={xTicks}
            tick={<CustomXTick />}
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
              wrapperStyle={{ fontSize: '11px', paddingBottom: '4px' }}
              formatter={(value) => <span style={{ color: 'var(--text-secondary)' }}>{value}</span>}
            />
          )}

          {/* Actual precipitation bars */}
          <Bar
            dataKey="effettiva"
            name="Effettiva"
            fill="#3b82f6"
            radius={[2, 2, 0, 0]}
            maxBarSize={14}
          />

          {/* Forecast precipitation line (if available) */}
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

          {/* Zero reference line */}
          <ReferenceLine y={0} stroke="var(--border)" />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Totals summary */}
      <div className="flex justify-around pt-2" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Totale effettivo</p>
          <p className="text-base font-semibold" style={{ color: '#3b82f6' }}>
            {totalActual < 0.1 ? '0 mm' : `${totalActual.toFixed(1)} mm`}
          </p>
        </div>
        {totalForecast !== null && (
          <div className="text-center">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Totale previsto</p>
            <p className="text-base font-semibold" style={{ color: 'var(--warning)' }}>
              {totalForecast < 0.1 ? '0 mm' : `${totalForecast.toFixed(1)} mm`}
            </p>
          </div>
        )}
        <div className="text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Prob. max</p>
          <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {Math.max(...data.map(d => d.prob))}%
          </p>
        </div>
      </div>
    </div>
  );
}
