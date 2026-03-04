import { useState, useCallback, useEffect } from 'react';
import type { SavedLocation, WeatherData } from './types';
import { useTheme } from './hooks/useTheme';
import { useFavorites } from './hooks/useFavorites';
import { useHistory } from './hooks/useHistory';
import { fetchHistoricalWeather } from './api/openmeteo';
import SearchBar from './components/SearchBar/SearchBar';
import WeatherView from './components/WeatherView/WeatherView';
import Sidebar from './components/Sidebar/Sidebar';
import ThemeToggle from './components/ThemeToggle/ThemeToggle';
import './App.css';

export default function App() {
  const { theme, cycleTheme } = useTheme();
  const { favorites, defaultLocation, addFavorite, removeFavorite, isFavorite, updateDefault } =
    useFavorites();
  const { history, pushHistory, removeFromHistory } = useHistory();

  const [currentLocation, setCurrentLocation] = useState<SavedLocation | null>(defaultLocation);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [days, setDays] = useState(7);

  const loadWeather = useCallback(async (location: SavedLocation, numDays: number) => {
    setLoading(true);
    setError(null);
    setWeatherData(null);
    try {
      const data = await fetchHistoricalWeather(location.latitude, location.longitude, numDays);
      setWeatherData(data);
    } catch {
      setError('Errore nel caricamento dei dati meteo. Controlla la connessione e riprova.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-load default location on first mount
  useEffect(() => {
    if (defaultLocation) {
      loadWeather(defaultLocation, 7);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleLocationSelect(location: SavedLocation) {
    setCurrentLocation(location);
    if (!defaultLocation) updateDefault(location);
    pushHistory(location);
    loadWeather(location, days);
    setSidebarOpen(false);
  }

  function handleDaysChange(newDays: number) {
    setDays(newDays);
    if (currentLocation) loadWeather(currentLocation, newDays);
  }

  const currentIsFav = currentLocation ? isFavorite(currentLocation.id) : false;

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header__inner">
          <div className="header__logo">
            <span className="header__logo-icon" aria-hidden>⛅</span>
            <div className="header__logo-text">
              <span className="header__logo-main">Che tempo era?</span>
              <span className="header__logo-sub">il meteo del passato</span>
            </div>
          </div>

          <SearchBar
            onSelect={handleLocationSelect}
            initialValue={currentLocation?.name ?? ''}
          />

          <div className="header__actions">
            <ThemeToggle theme={theme} onToggle={cycleTheme} />
            {/* Hamburger: visible only on mobile (hidden on desktop via CSS) */}
            <button
              className={`header__sidebar-btn ${sidebarOpen ? 'header__sidebar-btn--active' : ''}`}
              onClick={() => setSidebarOpen(o => !o)}
              aria-label="Gestisci località"
              title="Gestisci località"
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      {/* Content area: main + sidebar (sidebar persistent on desktop) */}
      <div className="content-area">
        <main className="main">
          {/* Welcome screen */}
          {!currentLocation && !loading && (
            <div className="welcome">
              <div className="welcome__icon" aria-hidden>⛅</div>
              <h1 className="welcome__title">Scopri com'era davvero il tempo</h1>
              <p className="welcome__desc">
                Cerca una città italiana per vedere il meteo degli ultimi giorni
                e confrontarlo con le previsioni originali
              </p>
              <div className="welcome__hint">
                <span>↑</span> Inizia cercando nella barra qui sopra
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="state-box">
              <div className="spinner" aria-label="Caricamento" />
              <p className="state-box__text">Caricamento dati meteo…</p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="state-box">
              <div className="state-box__icon" aria-hidden>⚠️</div>
              <p className="state-box__text">{error}</p>
              {currentLocation && (
                <button
                  className="state-box__retry"
                  onClick={() => loadWeather(currentLocation, days)}
                >
                  Riprova
                </button>
              )}
            </div>
          )}

          {/* Weather data */}
          {currentLocation && weatherData && !loading && (
            <WeatherView
              location={currentLocation}
              weatherData={weatherData}
              days={days}
              onDaysChange={handleDaysChange}
              isFavorite={currentIsFav}
              onToggleFavorite={() => {
                if (currentIsFav) removeFavorite(currentLocation.id);
                else addFavorite(currentLocation);
              }}
              isDefault={defaultLocation?.id === currentLocation.id}
              onSetDefault={() => updateDefault(currentLocation)}
            />
          )}
        </main>

        {/* Sidebar: always visible on desktop, overlay on mobile */}
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          favorites={favorites}
          history={history}
          defaultLocation={defaultLocation}
          currentLocation={currentLocation}
          onSelectLocation={handleLocationSelect}
          onAddFavorite={addFavorite}
          onRemoveFavorite={removeFavorite}
          onRemoveHistory={removeFromHistory}
          onSetDefault={updateDefault}
        />
      </div>

      {/* Mobile overlay (hidden on desktop via CSS) */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}
    </div>
  );
}
