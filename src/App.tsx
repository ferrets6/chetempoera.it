import { useState, useCallback, useEffect } from 'react';
import type { SavedLocation, WeatherData, HourlyData } from './types';
import { useTheme } from './hooks/useTheme';
import { useFavorites } from './hooks/useFavorites';
import { useHistory } from './hooks/useHistory';
import { useHourlyCache } from './hooks/useHourlyCache';
import { fetchHistoricalWeather } from './api/openmeteo';
import SmartSearchBar, { type SearchParams } from './components/SmartSearchBar/SmartSearchBar';
import WeatherView from './components/WeatherView/WeatherView';
import Sidebar from './components/Sidebar/Sidebar';
import ThemeToggle from './components/ThemeToggle/ThemeToggle';

interface WeatherState {
  data: WeatherData;
  startDate: Date;
  endDate: Date;
  days: number;
}

function formatDateRange(start: Date, end: Date): string {
  const fmt = (d: Date) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  if (start.toDateString() === end.toDateString()) return fmt(start);
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function App() {
  const { theme, cycleTheme } = useTheme();
  const { favorites, defaultLocation, addFavorite, removeFavorite, isFavorite, updateDefault } = useFavorites();
  const { history, pushHistory, removeFromHistory } = useHistory();
  const { getHourly, fetchAndCache, isLoading: isHourlyLoading } = useHourlyCache();

  const [currentLocation, setCurrentLocation] = useState<SavedLocation | null>(defaultLocation);
  const [weatherState, setWeatherState] = useState<WeatherState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadWeather = useCallback(async (location: SavedLocation, days: number, start?: Date, end?: Date) => {
    setLoading(true);
    setError(null);
    setWeatherState(null);
    try {
      const data = await fetchHistoricalWeather(
        location.latitude,
        location.longitude,
        days,
        location.timezone,
        start,
        end,
      );
      const endDate = end ?? (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d; })();
      const startDate = start ?? (() => { const d = new Date(endDate); d.setDate(d.getDate() - (days - 1)); return d; })();
      setWeatherState({ data, startDate, endDate, days });
    } catch {
      setError('Errore nel caricamento dei dati meteo. Controlla la connessione e riprova.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-load default location on first mount
  useEffect(() => {
    if (defaultLocation) loadWeather(defaultLocation, 7);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSearch({ location, startDate, endDate, days }: SearchParams) {
    setCurrentLocation(location);
    if (!defaultLocation) updateDefault(location);
    pushHistory(location);
    loadWeather(location, days, startDate, endDate);
    setSidebarOpen(false);
  }

  function handleSidebarLocationSelect(location: SavedLocation) {
    setCurrentLocation(location);
    pushHistory(location);
    loadWeather(location, weatherState?.days ?? 7);
    setSidebarOpen(false);
  }

  const handleNeedHourly = useCallback((date: string): Promise<HourlyData> => {
    if (!currentLocation) return Promise.reject(new Error('No location'));
    return fetchAndCache(date, currentLocation.latitude, currentLocation.longitude, currentLocation.timezone);
  }, [currentLocation, fetchAndCache]);

  const currentIsFav = currentLocation ? isFavorite(currentLocation.id) : false;
  const dateRangeLabel = weatherState ? formatDateRange(weatherState.startDate, weatherState.endDate) : undefined;

  return (
    <div
      className="h-dvh flex flex-col"
      style={{ background: 'var(--bg-primary)' }}
    >
      {/* ── Header ── */}
      <header
        data-section="header"
        className="sticky top-0 z-30 w-full"
        style={{
          background: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/*
          Mobile  (<sm): flex-col — row 1: logo + actions, row 2: search bar
          Desktop (sm+): flex-row — logo | search (flex-1) | actions
        */}
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">

          {/* Row 1 on mobile: logo + actions */}
          <div className="flex items-center gap-2">
            {/* Logo */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-2xl sm:text-3xl" aria-hidden>⛅</span>
              <div>
                <p className="text-base sm:text-xl font-bold leading-none" style={{ color: 'var(--text-primary)' }}>
                  Che tempo era?
                </p>
                <p className="text-xs leading-none mt-0.5 hidden sm:block" style={{ color: 'var(--text-muted)' }}>
                  il meteo del passato
                </p>
              </div>
            </div>

            {/* Actions — always in this row on mobile, pushed right via ml-auto */}
            <div className="ml-auto flex items-center gap-2 sm:hidden">
              <ThemeToggle theme={theme} onToggle={cycleTheme} />
              <button
                onClick={() => setSidebarOpen(o => !o)}
                className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150"
                style={{
                  background: sidebarOpen ? 'var(--accent-light)' : 'var(--bg-secondary)',
                  color: sidebarOpen ? 'var(--accent)' : 'var(--text-secondary)',
                  border: sidebarOpen ? '1px solid var(--accent)' : '1px solid transparent',
                }}
                aria-label="Gestisci località"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Search bar — full width on mobile, flex-1 on desktop */}
          <div className="flex-1 min-w-0">
            <SmartSearchBar
              onSearch={handleSearch}
              currentLocation={currentLocation}
              loading={loading}
              activeSearch={weatherState ? { startDate: weatherState.startDate, endDate: weatherState.endDate, days: weatherState.days } : undefined}
            />
          </div>

          {/* Actions — desktop only (hidden on mobile, already shown above) */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <ThemeToggle theme={theme} onToggle={cycleTheme} />
            <button
              onClick={() => setSidebarOpen(o => !o)}
              className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150"
              style={{
                background: sidebarOpen ? 'var(--accent-light)' : 'var(--bg-secondary)',
                color: sidebarOpen ? 'var(--accent)' : 'var(--text-secondary)',
                border: sidebarOpen ? '1px solid var(--accent)' : '1px solid transparent',
              }}
              aria-label="Gestisci località"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
          </div>

        </div>
      </header>

      {/* ── Main content + Sidebar ── */}
      <div className="flex flex-1 min-h-0">
        <main className="flex-1 min-w-0 overflow-y-auto py-6">

          {/* Welcome screen */}
          {!currentLocation && !loading && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center gap-6">
              <div className="text-7xl" aria-hidden>⛅</div>
              <div>
                <h1
                  className="text-2xl font-bold mb-2"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Scopri com'era davvero il tempo
                </h1>
                <p className="text-sm max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
                  Cerca una città italiana per vedere il meteo del passato
                  e confrontarlo con le previsioni originali
                </p>
              </div>
              <div
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
                style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
              >
                <span>↑</span>
                <span>Prova: "Roma Ferragosto 2023" o "Milano agosto 2019"</span>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
              <div
                className="w-10 h-10 border-3 rounded-full animate-spin"
                style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent', borderWidth: '3px' }}
                aria-label="Caricamento"
              />
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Caricamento dati meteo…</p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4 px-4 text-center">
              <span className="text-4xl" aria-hidden>⚠️</span>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{error}</p>
              {currentLocation && (
                <button
                  onClick={() => loadWeather(currentLocation, weatherState?.days ?? 7)}
                  className="px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-150"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  Riprova
                </button>
              )}
            </div>
          )}

          {/* Weather data */}
          {currentLocation && weatherState && !loading && (
            <WeatherView
              location={currentLocation}
              weatherData={weatherState.data}
              dateRangeLabel={dateRangeLabel}
              isFavorite={currentIsFav}
              onToggleFavorite={() => {
                if (currentIsFav) removeFavorite(currentLocation.id);
                else addFavorite(currentLocation);
              }}
              isDefault={defaultLocation?.id === currentLocation.id}
              onSetDefault={() => updateDefault(currentLocation)}
              onNeedHourly={handleNeedHourly}
              getCachedHourly={getHourly}
              isHourlyLoading={isHourlyLoading}
            />
          )}
        </main>

        {/* Sidebar: always visible on desktop, toggle overlay on mobile */}
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          favorites={favorites}
          history={history}
          defaultLocation={defaultLocation}
          currentLocation={currentLocation}
          onSelectLocation={handleSidebarLocationSelect}
          onAddFavorite={addFavorite}
          onRemoveFavorite={removeFavorite}
          onRemoveHistory={removeFromHistory}
          onSetDefault={updateDefault}
        />
      </div>
    </div>
  );
}
