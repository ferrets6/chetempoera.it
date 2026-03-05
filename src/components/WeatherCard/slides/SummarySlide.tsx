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
    good: { label: 'Previsione azzeccata', icon: '✓', bg: 'var(--success-bg)', color: 'var(--success)' },
    ok:   { label: 'Previsione vicina', icon: '~', bg: 'var(--warning-bg)', color: 'var(--warning)' },
    bad:  { label: 'Previsione sbagliata', icon: '✗', bg: 'var(--danger-bg)', color: 'var(--danger)' },
  }[overall];

  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
      style={{ background: config.bg, color: config.color }}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-lg">{icon}</span>
      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{value}</span>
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
    <div className="flex flex-col items-center text-center gap-4 py-4 px-4">
      {/* Weather icon + condition */}
      <div className="flex flex-col items-center gap-2">
        <WeatherIcon iconKey={condition.iconKey} size={72} />
        <span className="text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
          {condition.label}
        </span>
      </div>

      {/* Verdict */}
      {hasForecast && tempAcc && precipAcc && (
        <VerdictBadge tempAcc={tempAcc} precipAcc={precipAcc} />
      )}
      {!hasForecast && (
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Previsioni non disponibili per questo periodo
        </span>
      )}

      {/* Key stats */}
      <div
        className="grid grid-cols-4 gap-2 w-full pt-3 mt-1"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        <StatItem
          icon={
            <span className="flex gap-0.5 justify-center">
              <span style={{ color: 'var(--danger)' }}>{roundTemp(actual.tempMax)}</span>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <span style={{ color: 'var(--ok)' }}>{roundTemp(actual.tempMin)}</span>
            </span>
          }
          label="Temp"
          value=""
        />
        <StatItem
          icon="💧"
          label="Precipitazioni"
          value={formatPrecip(actual.precipitationSum)}
        />
        <StatItem
          icon={
            <span style={{ display: 'inline-block', transform: `rotate(${actual.windDirectionDominant}deg)` }}>💨</span>
          }
          label={`Vento ${windDir}`}
          value={formatWind(actual.windSpeedMax)}
        />
        <StatItem
          icon="☀️"
          label="Sole"
          value={formatSunshine(actual.sunshineDurationHours)}
        />
      </div>

      {/* Forecast comparison row */}
      {hasForecast && forecast && (
        <div
          className="w-full pt-3 text-xs"
          style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}
        >
          <p>
            Prev. 🌡 {roundTemp(forecast.tempMax)}/{roundTemp(forecast.tempMin)}
            <span
              className="ml-1.5 px-1.5 py-0.5 rounded-md font-medium"
              style={{
                background: tempAcc === 'good' ? 'var(--success-bg)' : tempAcc === 'ok' ? 'var(--warning-bg)' : 'var(--danger-bg)',
                color: tempAcc === 'good' ? 'var(--success)' : tempAcc === 'ok' ? 'var(--warning)' : 'var(--danger)',
              }}
            >
              {tempAcc === 'good' ? '✓' : tempAcc === 'ok' ? '~' : '✗'}
            </span>
            {' · '}
            💧 {formatPrecip(forecast.precipitationSum)}
            <span
              className="ml-1.5 px-1.5 py-0.5 rounded-md font-medium"
              style={{
                background: precipAcc === 'good' ? 'var(--success-bg)' : precipAcc === 'ok' ? 'var(--warning-bg)' : 'var(--danger-bg)',
                color: precipAcc === 'good' ? 'var(--success)' : precipAcc === 'ok' ? 'var(--warning)' : 'var(--danger)',
              }}
            >
              {precipAcc === 'good' ? '✓' : precipAcc === 'ok' ? '~' : '✗'}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
