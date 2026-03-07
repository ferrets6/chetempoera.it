import type { SavedLocation, WeatherData, HourlyData } from '../../types';
import WeatherCard from '../WeatherCard/WeatherCard';

interface Props {
  location: SavedLocation;
  weatherData: WeatherData;
  dateRangeLabel?: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isDefault: boolean;
  onSetDefault: () => void;
  onNeedHourly: (date: string) => Promise<HourlyData>;
  getCachedHourly: (date: string) => HourlyData | undefined;
  isHourlyLoading: (date: string) => boolean;
}

export default function WeatherView({
  location,
  weatherData,
  dateRangeLabel,
  isFavorite,
  onToggleFavorite,
  isDefault,
  onSetDefault,
  onNeedHourly,
  getCachedHourly,
  isHourlyLoading,
}: Props) {
  const { actual, forecast } = weatherData;
  const forecastByDate = new Map(forecast?.map(d => [d.date, d]) ?? []);

  return (
    <section className="w-full max-w-2xl mx-auto px-4 pb-12">

      {/* ── Location header ── */}
      <div
        data-section="location-header"
        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3 mb-6 pt-2"
      >
        {/* City + date info */}
        <div className="min-w-0">
          <h2
            className="text-2xl font-bold leading-tight truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {location.name}
          </h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {location.admin1 && `${location.admin1} · `}
            {dateRangeLabel}
          </p>
          {forecast === null && (
            <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: 'var(--warning)' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L2 22h20L12 2zm0 3.5l7.5 13.5H4.5L12 5.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"/>
              </svg>
              Confronto previsioni disponibile solo dal 2021
            </p>
          )}
        </div>

        {/* Action buttons — wrap on mobile */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            onClick={onToggleFavorite}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-150"
            style={{
              background: isFavorite ? 'var(--accent-light)' : 'var(--bg-secondary)',
              color: isFavorite ? 'var(--accent)' : 'var(--text-secondary)',
              border: isFavorite ? '1px solid var(--accent)' : '1px solid transparent',
            }}
            title={isFavorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
            </svg>
            {isFavorite ? 'Preferita' : 'Salva'}
          </button>

          {isDefault ? (
            <span
              className="px-3 py-1.5 rounded-xl text-xs font-medium"
              style={{ background: 'var(--success-bg)', color: 'var(--success)' }}
            >
              ✓ Predefinita
            </span>
          ) : (
            <button
              onClick={onSetDefault}
              className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-150"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              title="Imposta come posizione predefinita"
            >
              Imposta predefinita
            </button>
          )}
        </div>
      </div>

      {/* ── Weather cards ── */}
      <div className="flex flex-col gap-4">
        {[...actual].reverse().map(day => (
          <WeatherCard
            key={day.date}
            actual={day}
            forecast={forecastByDate.get(day.date)}
            lat={location.latitude}
            lon={location.longitude}
            timezone={location.timezone}
            onNeedHourly={onNeedHourly}
            getCachedHourly={getCachedHourly}
            isHourlyLoading={isHourlyLoading}
          />
        ))}
      </div>
    </section>
  );
}
