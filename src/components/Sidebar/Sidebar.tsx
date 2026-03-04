import type { SavedLocation } from '../../types';
import './Sidebar.css';

interface Props {
  open: boolean;
  onClose: () => void;
  favorites: SavedLocation[];
  history: SavedLocation[];
  defaultLocation: SavedLocation | null;
  currentLocation: SavedLocation | null;
  onSelectLocation: (location: SavedLocation) => void;
  onAddFavorite: (location: SavedLocation) => void;
  onRemoveFavorite: (id: string) => void;
  onRemoveHistory: (id: string) => void;
  onSetDefault: (location: SavedLocation | null) => void;
}

function LocationRow({
  location,
  isCurrent,
  isDefault,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onSetDefault,
  onRemove,
}: {
  location: SavedLocation;
  isCurrent: boolean;
  isDefault: boolean;
  isFavorite: boolean;
  onSelect: () => void;
  onToggleFavorite?: () => void;
  onSetDefault?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className={`sidebar-location ${isCurrent ? 'sidebar-location--current' : ''}`}>
      <button className="sidebar-location__btn" onClick={onSelect}>
        <span className="sidebar-location__name">{location.name}</span>
        <span className="sidebar-location__region">{location.admin1}</span>
      </button>

      <div className="sidebar-location__actions">
        {/* Favorite toggle */}
        {onToggleFavorite && (
          <button
            className={`sidebar-location__icon-btn ${isFavorite ? 'sidebar-location__icon-btn--fav' : ''}`}
            onClick={onToggleFavorite}
            title={isFavorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
          >
            {isFavorite ? '★' : '☆'}
          </button>
        )}

        {/* Default toggle: ⊕ if is default (click to remove), ⊙ if not (click to set) */}
        {onSetDefault && (
          isDefault ? (
            <button
              className="sidebar-location__icon-btn sidebar-location__icon-btn--default"
              onClick={onSetDefault}
              title="Rimuovi come predefinita"
            >
              ⊕
            </button>
          ) : (
            <button
              className="sidebar-location__icon-btn"
              onClick={onSetDefault}
              title="Imposta come predefinita"
            >
              ⊙
            </button>
          )
        )}

        {/* Remove from list */}
        {onRemove && (
          <button
            className="sidebar-location__icon-btn sidebar-location__icon-btn--danger"
            onClick={onRemove}
            title="Rimuovi"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}

export default function Sidebar({
  open,
  onClose,
  favorites,
  history,
  defaultLocation,
  currentLocation,
  onSelectLocation,
  onAddFavorite,
  onRemoveFavorite,
  onRemoveHistory,
  onSetDefault,
}: Props) {
  const historyOnly = history.filter(h => !favorites.some(f => f.id === h.id));
  const isFavorite = (id: string) => favorites.some(f => f.id === id);

  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
      <div className="sidebar__header">
        <h2 className="sidebar__title">Località</h2>
        {/* Rendered only on mobile via CSS */}
        <button className="sidebar__close" onClick={onClose} aria-label="Chiudi">×</button>
      </div>

      <div className="sidebar__content">
        {/* Preferiti */}
        <section className="sidebar__section">
          <h3 className="sidebar__section-title">
            Preferiti
            {favorites.length > 0 && (
              <span className="sidebar__count">{favorites.length}</span>
            )}
          </h3>
          {favorites.length === 0 ? (
            <p className="sidebar__empty">
              Clicca ☆ su una città per aggiungerla ai preferiti
            </p>
          ) : (
            <div className="sidebar__list">
              {favorites.map(loc => (
                <LocationRow
                  key={loc.id}
                  location={loc}
                  isCurrent={currentLocation?.id === loc.id}
                  isDefault={defaultLocation?.id === loc.id}
                  isFavorite
                  onSelect={() => onSelectLocation(loc)}
                  onToggleFavorite={() => onRemoveFavorite(loc.id)}
                  onSetDefault={() =>
                    defaultLocation?.id === loc.id
                      ? onSetDefault(null)
                      : onSetDefault(loc)
                  }
                  onRemove={() => onRemoveFavorite(loc.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Cronologia */}
        {historyOnly.length > 0 && (
          <section className="sidebar__section">
            <h3 className="sidebar__section-title">
              Cronologia
              <span className="sidebar__count">{historyOnly.length}</span>
            </h3>
            <div className="sidebar__list">
              {historyOnly.map(loc => (
                <LocationRow
                  key={loc.id}
                  location={loc}
                  isCurrent={currentLocation?.id === loc.id}
                  isDefault={defaultLocation?.id === loc.id}
                  isFavorite={isFavorite(loc.id)}
                  onSelect={() => onSelectLocation(loc)}
                  onToggleFavorite={() =>
                    isFavorite(loc.id)
                      ? onRemoveFavorite(loc.id)
                      : onAddFavorite(loc)
                  }
                  onSetDefault={() =>
                    defaultLocation?.id === loc.id
                      ? onSetDefault(null)
                      : onSetDefault(loc)
                  }
                  onRemove={() => onRemoveHistory(loc.id)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {favorites.length === 0 && historyOnly.length === 0 && (
          <div className="sidebar__all-empty">
            <span aria-hidden>🗺</span>
            <p>Cerca una città per iniziare</p>
          </div>
        )}
      </div>

      <div className="sidebar__footer">
        <div className="sidebar__footer-row">
          <span className="sidebar__footer-text">
            Dati: <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
          </span>
          <a
            href="https://github.com/ferrets6/chetempoera.it"
            target="_blank"
            rel="noopener noreferrer"
            className="sidebar__footer-gh"
            title="GitHub"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </aside>
  );
}
