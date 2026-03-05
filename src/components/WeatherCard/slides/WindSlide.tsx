import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { HourlyWeather } from '../../../types';
import { getWindDirection } from '../../../utils/weather';

interface Props {
  actual: HourlyWeather;
  forecast?: HourlyWeather | null;
}

function WindArrow({ degrees, speed }: { degrees: number; speed: number }) {
  const opacity = Math.min(1, 0.4 + speed / 60);
  return (
    <div className="flex flex-col items-center gap-0.5" style={{ opacity }} title={`${Math.round(speed)} km/h ${getWindDirection(degrees)}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--accent)" style={{ transform: `rotate(${degrees}deg)` }}>
        <path d="M12 2L8 10h3v10h2V10h3L12 2z" />
      </svg>
      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{getWindDirection(degrees)}</span>
    </div>
  );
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

export default function WindSlide({ actual, forecast }: Props) {
  const data = actual.time.map((t, i) => ({
    hour: t.slice(11, 13) + ':00',
    effettiva: Math.round(actual.windSpeed10m[i] ?? 0),
    previsione: forecast ? Math.round(forecast.windSpeed10m[i] ?? 0) : undefined,
    direction: actual.windDirection10m[i] ?? 0,
  }));

  const xTicks = data.filter((_, i) => i % 3 === 0).map(d => d.hour);
  const arrowPoints = data.filter((_, i) => i % 3 === 0);
  const maxSpeed = Math.max(...data.map(d => Math.max(d.effettiva, d.previsione ?? 0)));
  const avgSpeed = Math.round(data.reduce((a, b) => a + b.effettiva, 0) / data.length);

  return (
    <div className="flex flex-col gap-3 py-3 px-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-center" style={{ color: 'var(--text-muted)' }}>
        Vento nelle 24 ore
      </h3>

      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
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
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }}
              formatter={(v) => <span style={{ color: 'var(--text-secondary)' }}>{v}</span>} />
          )}
          <Area type="monotone" dataKey="effettiva" name="Effettiva"
            stroke="var(--accent)" strokeWidth={2.5} fill="url(#windGrad)"
            dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
          {forecast && (
            <Line type="monotone" dataKey="previsione" name="Previsione"
              stroke="var(--warning)" strokeWidth={2} strokeDasharray="5 3"
              dot={false} activeDot={{ r: 3, strokeWidth: 0 }} />
          )}
        </ComposedChart>
      </ResponsiveContainer>

      {/* Direction arrows every 3h */}
      <div className="flex justify-around px-2">
        {arrowPoints.map(pt => <WindArrow key={pt.hour} degrees={pt.direction} speed={pt.effettiva} />)}
      </div>

      {/* Stats */}
      <div className="flex justify-around pt-2" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Media</p>
          <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>{avgSpeed} km/h</p>
        </div>
        <div className="text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Massima</p>
          <p className="text-base font-semibold" style={{ color: 'var(--danger)' }}>{maxSpeed} km/h</p>
        </div>
        <div className="text-center">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Dir. ore 12</p>
          <p className="text-base font-semibold" style={{ color: 'var(--accent)' }}>
            {getWindDirection(actual.windDirection10m[12] ?? 0)}
          </p>
        </div>
      </div>
    </div>
  );
}
