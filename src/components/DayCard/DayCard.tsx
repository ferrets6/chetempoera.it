import type { DailyWeather } from '../../types';
import WeatherIcon from '../WeatherIcon/WeatherIcon';
import { getWeatherCondition, getWindDirection, getTempAccuracy, getPrecipAccuracy } from '../../utils/weather';
import { formatDate, isYesterday, roundTemp, formatPrecip, formatWind, formatSunshine } from '../../utils/format';
import './DayCard.css';

interface Props {
  actual: DailyWeather;
  forecast?: DailyWeather;
}

const accuracyEmoji: Record<'good' | 'ok' | 'bad', string> = {
  good: '✓',
  ok: '~',
  bad: '✗',
};

const accuracyLabel: Record<'good' | 'ok' | 'bad', string> = {
  good: 'Azzeccata',
  ok: 'Vicina',
  bad: 'Sbagliata',
};

export default function DayCard({ actual, forecast }: Props) {
  const cond = getWeatherCondition(actual.weatherCode);
  const { dayName, dayNum, monthName } = formatDate(actual.date);
  const yesterday = isYesterday(actual.date);

  const tempAcc = forecast ? getTempAccuracy(actual.tempMax, forecast.tempMax) : null;
  const precipAcc = forecast ? getPrecipAccuracy(actual.precipitationSum, forecast.precipitationSum) : null;

  const dayLabel = yesterday ? 'Ieri' : dayName;

  return (
    <article className="day-card">
      {/* Main row */}
      <div className="day-card__main">
        <WeatherIcon iconKey={cond.iconKey} size={34} className="day-card__icon" />

        <div className="day-card__date">
          <span className="day-card__dayname">{dayLabel}</span>
          <span className="day-card__daynum">{dayNum} {monthName}</span>
        </div>

        <span className="day-card__condition">{cond.label}</span>

        <div className="day-card__stats">
          <span className="day-card__temp">
            <strong>{roundTemp(actual.tempMax)}</strong>
            <span className="day-card__temp-min"> / {roundTemp(actual.tempMin)}</span>
            <span className="day-card__temp-mean"> ({roundTemp(actual.tempMean)})</span>
          </span>
          <span className="day-card__chip">💧 {formatPrecip(actual.precipitationSum)}</span>
          <span className="day-card__chip">
            💨 {formatWind(actual.windSpeedMax)}
            <span className="day-card__dir"> {getWindDirection(actual.windDirectionDominant)}</span>
          </span>
          <span className="day-card__chip">☀ {formatSunshine(actual.sunshineDurationHours)}</span>
        </div>
      </div>

      {/* Forecast comparison row */}
      {forecast && tempAcc && precipAcc && (
        <div className="day-card__comparison">
          <span className="day-card__comparison-label">Prev.</span>

          <span className="day-card__prev-val">
            🌡 {roundTemp(forecast.tempMax)}/{roundTemp(forecast.tempMin)}
          </span>
          <span className="day-card__arrow">→</span>
          <span className="day-card__real-val">
            {roundTemp(actual.tempMax)}/{roundTemp(actual.tempMin)}
          </span>
          <span
            className={`day-card__badge day-card__badge--${tempAcc}`}
            title={`Temperatura: ${accuracyLabel[tempAcc]}`}
          >
            {accuracyEmoji[tempAcc]}
          </span>

          <span className="day-card__comparison-sep">·</span>

          <span className="day-card__prev-val">
            💧 {formatPrecip(forecast.precipitationSum)}
          </span>
          <span className="day-card__arrow">→</span>
          <span className="day-card__real-val">
            {formatPrecip(actual.precipitationSum)}
          </span>
          <span
            className={`day-card__badge day-card__badge--${precipAcc}`}
            title={`Pioggia: ${accuracyLabel[precipAcc]}`}
          >
            {accuracyEmoji[precipAcc]}
          </span>
        </div>
      )}
    </article>
  );
}
