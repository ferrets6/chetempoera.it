import type { SavedLocation, WeatherData } from '../../types';
import DayCard from '../DayCard/DayCard';
import './WeatherView.css';

interface Props {
  location: SavedLocation;
  weatherData: WeatherData;
  days: number;
  onDaysChange: (days: number) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isDefault: boolean;
  onSetDefault: () => void;
}

const DAY_OPTIONS = [7, 14, 30];

export default function WeatherView({
  location,
  weatherData,
  days,
  onDaysChange,
  isFavorite,
  onToggleFavorite,
  isDefault,
  onSetDefault,
}: Props) {
  const { actual, forecast } = weatherData;

  // Build a map from date -> forecast day for O(1) lookup
  const forecastByDate = new Map(forecast?.map(d => [d.date, d]) ?? []);

  return (
    <section className="weather-view">
      {/* Location header */}
      <div className="weather-view__location">
        <div className="weather-view__location-info">
          <h2 className="weather-view__city">{location.name}</h2>
          {location.admin1 && (
            <span className="weather-view__region">{location.admin1}</span>
          )}
        </div>
        <div className="weather-view__actions">
          <button
            className={`weather-view__action-btn ${isFavorite ? 'weather-view__action-btn--active' : ''}`}
            onClick={onToggleFavorite}
            title={isFavorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
          >
            {isFavorite ? '★' : '☆'} {isFavorite ? 'Preferita' : 'Preferiti'}
          </button>
          {!isDefault && (
            <button
              className="weather-view__action-btn"
              onClick={onSetDefault}
              title="Imposta come posizione predefinita"
            >
              ⊕ Imposta predefinita
            </button>
          )}
          {isDefault && (
            <span className="weather-view__default-badge">Predefinita</span>
          )}
        </div>
      </div>

      {/* Period selector */}
      <div className="weather-view__period">
        <span className="weather-view__period-label">Ultimi</span>
        <div className="weather-view__period-tabs">
          {DAY_OPTIONS.map(d => (
            <button
              key={d}
              className={`weather-view__period-tab ${days === d ? 'weather-view__period-tab--active' : ''}`}
              onClick={() => onDaysChange(d)}
            >
              {d} giorni
            </button>
          ))}
        </div>
        {forecast === null && (
          <span className="weather-view__no-forecast">
            ℹ Confronto previsioni disponibile solo dal 2021
          </span>
        )}
      </div>

      {/* Cards */}
      <div className="weather-view__cards">
        {[...actual].reverse().map(day => (
          <DayCard
            key={day.date}
            actual={day}
            forecast={forecastByDate.get(day.date)}
          />
        ))}
      </div>
    </section>
  );
}
