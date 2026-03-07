import type { DailyWeather } from '../../../types';
import WeatherIcon from '../../WeatherIcon/WeatherIcon';
import { getWeatherCondition, getWindDirection, getTempAccuracy, getPrecipAccuracy } from '../../../utils/weather';
import { roundTemp, formatPrecip, formatWind, formatSunshine } from '../../../utils/format';

interface Props {
  actual: DailyWeather;
  forecast?: DailyWeather;
}

type Accuracy = 'good' | 'ok' | 'bad';

function VerdictBadge({ tempAcc, precipAcc }: { tempAcc: Accuracy; precipAcc: Accuracy }) {
  const overall: Accuracy = tempAcc === 'bad' || precipAcc === 'bad' ? 'bad'
    : tempAcc === 'ok' || precipAcc === 'ok' ? 'ok' : 'good';

  const config = {
    good: { label: 'Azzeccata', icon: '✓', bg: 'var(--success-bg)', color: 'var(--success)' },
    ok:   { label: 'Vicina',    icon: '~', bg: 'var(--warning-bg)', color: 'var(--warning)' },
    bad:  { label: 'Sbagliata', icon: '✗', bg: 'var(--danger-bg)',  color: 'var(--danger)' },
  }[overall];

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
      style={{ background: config.bg, color: config.color }}
    >
      <span>{config.icon}</span>
      <span className="hidden sm:inline">{config.label}</span>
    </span>
  );
}

function StatRow({
  emoji,
  label,
  forecastNode,
  actualNode,
  accuracy,
  hasForecast,
}: {
  emoji: string;
  label: string;
  forecastNode: React.ReactNode;
  actualNode: React.ReactNode;
  accuracy?: Accuracy | null;
  hasForecast: boolean;
}) {
  const rowBg =
    accuracy === 'bad' ? 'rgba(220,38,38,0.08)' :
    accuracy === 'ok'  ? 'rgba(217,119,6,0.07)'  :
    'transparent';

  return (
    <div
      className="flex items-center gap-1 rounded-lg px-1 py-0.5"
      style={{ background: rowBg }}
    >
      {/* Emoji — always visible */}
      <span className="text-sm w-5 text-center shrink-0 leading-none">{emoji}</span>

      {/* Label — desktop only */}
      <span
        className="hidden sm:block text-xs shrink-0 truncate"
        style={{ color: 'var(--text-muted)', minWidth: '3.5rem', maxWidth: '3.5rem' }}
      >
        {label}
      </span>

      {/* Forecast value */}
      {hasForecast && (
        <span className="flex-1 text-right text-xs min-w-0" style={{ color: 'var(--text-muted)' }}>
          {forecastNode ?? <span style={{ opacity: 0.3 }}>—</span>}
        </span>
      )}

      {/* Actual value */}
      <span className="flex-1 text-right text-xs font-semibold min-w-0" style={{ color: 'var(--text-primary)' }}>
        {actualNode}
      </span>

    </div>
  );
}

export default function SummarySlide({ actual, forecast }: Props) {
  const condition = getWeatherCondition(actual.weatherCode);
  const windDir = getWindDirection(actual.windDirectionDominant);

  const hasForecast = !!forecast;
  const tempAcc = hasForecast ? getTempAccuracy(actual.tempMax, forecast!.tempMax) : null;
  const precipAcc = hasForecast ? getPrecipAccuracy(actual.precipitationSum, forecast!.precipitationSum) : null;

  // roundTemp() already includes the ° symbol
  const tempNode = (max: number, min: number) => (
    <span className="whitespace-nowrap">
      <span style={{ color: 'var(--danger)' }}>{roundTemp(max)}</span>
      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>/</span>
      <span style={{ color: 'var(--ok)' }}>{roundTemp(min)}</span>
    </span>
  );

  return (
    <div
      data-section="summary-slide"
      className="flex items-center gap-0 py-4 px-4 h-full"
    >
      {/* ── Left: icon + condition + verdict ── */}
      <div className="flex flex-col items-center gap-2 flex-none w-[36%] sm:w-[45%] pr-3 sm:pr-4">
        <WeatherIcon iconKey={condition.iconKey} size={48} />
        <span className="text-xs font-medium text-center leading-tight" style={{ color: 'var(--text-secondary)' }}>
          {condition.label}
        </span>
        {hasForecast && tempAcc && precipAcc
          ? <VerdictBadge tempAcc={tempAcc} precipAcc={precipAcc} />
          : <span className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>No prev.</span>
        }
      </div>

      {/* ── Divider ── */}
      <div className="self-stretch w-px shrink-0" style={{ background: 'var(--border)' }} />

      {/* ── Right: 3-column stats table ── */}
      <div className="flex flex-col gap-1 flex-1 pl-2 sm:pl-4 min-w-0">

        {/* Column headers (only when forecast data is available) */}
        {hasForecast && (
          <div className="flex items-center gap-1 px-1 mb-0.5">
            <span className="w-5 shrink-0" />
            <span className="hidden sm:block shrink-0" style={{ minWidth: '3.5rem', maxWidth: '3.5rem' }} />
            <span className="flex-1 text-right" style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.6 }}>Prev.</span>
            <span className="flex-1 text-right" style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.6 }}>Reale</span>
            <span className="w-4 shrink-0" />
          </div>
        )}

        {/* Temperature */}
        <StatRow
          emoji="🌡️"
          label="Temp."
          forecastNode={hasForecast ? tempNode(forecast!.tempMax, forecast!.tempMin) : null}
          actualNode={tempNode(actual.tempMax, actual.tempMin)}
          accuracy={tempAcc}
          hasForecast={hasForecast}
        />

        {/* Precipitation */}
        <StatRow
          emoji="💧"
          label="Precip."
          forecastNode={hasForecast ? formatPrecip(forecast!.precipitationSum) : null}
          actualNode={formatPrecip(actual.precipitationSum)}
          accuracy={precipAcc}
          hasForecast={hasForecast}
        />

        {/* Wind */}
        <StatRow
          emoji="💨"
          label={`V. ${windDir}`}
          forecastNode={hasForecast ? formatWind(forecast!.windSpeedMax) : null}
          actualNode={formatWind(actual.windSpeedMax)}
          accuracy={null}
          hasForecast={hasForecast}
        />

        {/* Sunshine — forecast not available from forecast API */}
        <StatRow
          emoji="☀️"
          label="Sole"
          forecastNode={null}
          actualNode={formatSunshine(actual.sunshineDurationHours)}
          accuracy={null}
          hasForecast={hasForecast}
        />
      </div>
    </div>
  );
}
