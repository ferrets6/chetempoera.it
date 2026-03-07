import type { DailyWeather } from '../../../types';
import WeatherIcon from '../../WeatherIcon/WeatherIcon';
import { getWeatherCondition, getWindDirection, getTempAccuracy, getPrecipAccuracy } from '../../../utils/weather';
import { roundTemp, formatPrecip, formatWind, formatSunshine } from '../../../utils/format';

interface Props {
  actual: DailyWeather;
  forecast?: DailyWeather;
}

function VerdictBadge({ tempAcc, precipAcc }: { tempAcc: 'good' | 'ok' | 'bad'; precipAcc: 'good' | 'ok' | 'bad' }) {
  const overall = tempAcc === 'bad' || precipAcc === 'bad' ? 'bad'
    : tempAcc === 'ok' || precipAcc === 'ok' ? 'ok' : 'good';

  const config = {
    good: { label: 'Azzeccata', icon: '✓', bg: 'var(--success-bg)', color: 'var(--success)' },
    ok:   { label: 'Vicina',    icon: '~', bg: 'var(--warning-bg)', color: 'var(--warning)' },
    bad:  { label: 'Sbagliata', icon: '✗', bg: 'var(--danger-bg)',  color: 'var(--danger)' },
  }[overall];

  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: config.bg, color: config.color }}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
}

function StatRow({ emoji, label, value }: { emoji: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <span className="text-sm w-4 text-center shrink-0">{emoji}</span>
      <span className="text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="text-xs font-semibold ml-auto text-right" style={{ color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}

export default function SummarySlide({ actual, forecast }: Props) {
  const condition = getWeatherCondition(actual.weatherCode);
  const windDir = getWindDirection(actual.windDirectionDominant);

  const hasForecast = !!forecast;
  const tempAcc = hasForecast ? getTempAccuracy(actual.tempMax, forecast!.tempMax) : null;
  const precipAcc = hasForecast ? getPrecipAccuracy(actual.precipitationSum, forecast!.precipitationSum) : null;

  return (
    <div
      data-section="summary-slide"
      className="flex items-center gap-0 py-4 px-4 h-full"
    >
      {/* ── Left: icon + condition + verdict ── */}
      <div className="flex flex-col items-center gap-2.5 flex-none w-[45%] pr-4">
        <WeatherIcon iconKey={condition.iconKey} size={52} />
        <span className="text-xs font-medium text-center leading-tight" style={{ color: 'var(--text-secondary)' }}>
          {condition.label}
        </span>
        {hasForecast && tempAcc && precipAcc
          ? <VerdictBadge tempAcc={tempAcc} precipAcc={precipAcc} />
          : <span className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>No previsioni</span>
        }
      </div>

      {/* ── Divider ── */}
      <div className="self-stretch w-px shrink-0" style={{ background: 'var(--border)' }} />

      {/* ── Right: stats ── */}
      <div className="flex flex-col gap-2.5 flex-1 pl-4">
        <StatRow
          emoji="🌡️"
          label="Temp"
          value={
            <span>
              <span style={{ color: 'var(--danger)' }}>{roundTemp(actual.tempMax)}°</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> / </span>
              <span style={{ color: 'var(--ok)' }}>{roundTemp(actual.tempMin)}°</span>
            </span>
          }
        />
        <StatRow
          emoji="💧"
          label="Precip."
          value={formatPrecip(actual.precipitationSum)}
        />
        <StatRow
          emoji="💨"
          label={`Vento ${windDir}`}
          value={formatWind(actual.windSpeedMax)}
        />
        <StatRow
          emoji="☀️"
          label="Sole"
          value={formatSunshine(actual.sunshineDurationHours)}
        />
      </div>
    </div>
  );
}
