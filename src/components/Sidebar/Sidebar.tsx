import type { SavedLocation } from '../../types';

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

function IconBtn({
  onClick,
  title,
  active = false,
  danger = false,
  children,
}: {
  onClick: () => void;
  title: string;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-7 h-7 rounded-lg flex items-center justify-center text-sm transition-all duration-150 shrink-0"
      style={{
        background: active ? 'var(--accent-light)' : danger ? 'var(--danger-bg)' : 'transparent',
        color: active ? 'var(--accent)' : danger ? 'var(--danger)' : 'var(--text-muted)',
      }}
      onMouseOver={e => { if (!active && !danger) (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
      onMouseOut={e => { if (!active && !danger) (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
    >
      {children}
    </button>
  );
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
    <div
      className="flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all duration-150"
      style={{
        background: isCurrent ? 'var(--accent-light)' : 'transparent',
        border: isCurrent ? '1px solid var(--accent)' : '1px solid transparent',
      }}
    >
      <button
        className="flex-1 text-left min-w-0"
        onClick={onSelect}
      >
        <p className="text-sm font-medium truncate" style={{ color: isCurrent ? 'var(--accent)' : 'var(--text-primary)' }}>
          {location.name}
        </p>
        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{location.admin1}</p>
      </button>

      <div className="flex items-center gap-0.5 shrink-0">
        {onToggleFavorite && (
          <IconBtn onClick={onToggleFavorite} title={isFavorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'} active={isFavorite}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
            </svg>
          </IconBtn>
        )}
        {onSetDefault && (
          <IconBtn onClick={onSetDefault} title={isDefault ? 'Rimuovi come predefinita' : 'Imposta come predefinita'} active={isDefault}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill={isDefault ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              {isDefault && <circle cx="12" cy="12" r="4" fill="white"/>}
            </svg>
          </IconBtn>
        )}
        {onRemove && (
          <IconBtn onClick={onRemove} title="Rimuovi" danger>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </IconBtn>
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
  const isFav = (id: string) => favorites.some(f => f.id === id);

  return (
    <>
      {/* Overlay — mobile only, closes sidebar on click outside */}
      {open && (
        <div
          className="fixed inset-0 z-40 lg:hidden animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.4)' }}
          onClick={onClose}
          aria-hidden
        />
      )}

      {/* Sidebar panel
          Mobile: fixed overlay, slides in/out
          Desktop (lg+): static in flex layout, always visible */}
      <aside
        className={[
          'flex flex-col transition-transform duration-300',
          // Mobile: fixed full-height overlay on the right
          'fixed top-0 right-0 h-full z-50',
          // Mobile open/closed
          open ? 'translate-x-0' : 'translate-x-full',
          // Desktop: static in layout flow, always visible
          'lg:static lg:translate-x-0 lg:h-full lg:z-auto lg:shadow-none',
        ].join(' ')}
        style={{
          width: 'var(--sidebar-w)',
          background: 'var(--bg-sidebar)',
          borderLeft: '1px solid var(--border)',
          boxShadow: open ? 'var(--shadow-lg)' : undefined,
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-4 shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Località</h2>
          {/* Close button: hidden on desktop */}
          <button
            onClick={onClose}
            className="lg:hidden w-7 h-7 rounded-lg flex items-center justify-center transition-colors duration-150"
            style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }}
            aria-label="Chiudi"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-5">

          {/* Preferiti */}
          <section>
            <div className="flex items-center gap-2 mb-2 px-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Preferiti
              </h3>
              {favorites.length > 0 && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-xs font-medium"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  {favorites.length}
                </span>
              )}
            </div>
            {favorites.length === 0 ? (
              <p className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
                Salva una città per aggiungerla qui
              </p>
            ) : (
              <div className="flex flex-col gap-1">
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
                      defaultLocation?.id === loc.id ? onSetDefault(null) : onSetDefault(loc)
                    }
                    onRemove={() => onRemoveFavorite(loc.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Cronologia */}
          {historyOnly.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-2 px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Cronologia
                </h3>
                <span
                  className="px-1.5 py-0.5 rounded-full text-xs font-medium"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                >
                  {historyOnly.length}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {historyOnly.map(loc => (
                  <LocationRow
                    key={loc.id}
                    location={loc}
                    isCurrent={currentLocation?.id === loc.id}
                    isDefault={defaultLocation?.id === loc.id}
                    isFavorite={isFav(loc.id)}
                    onSelect={() => onSelectLocation(loc)}
                    onToggleFavorite={() =>
                      isFav(loc.id) ? onRemoveFavorite(loc.id) : onAddFavorite(loc)
                    }
                    onSetDefault={() =>
                      defaultLocation?.id === loc.id ? onSetDefault(null) : onSetDefault(loc)
                    }
                    onRemove={() => onRemoveHistory(loc.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Empty state */}
          {favorites.length === 0 && historyOnly.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8" style={{ color: 'var(--text-muted)' }}>
              <span className="text-3xl" aria-hidden>🗺️</span>
              <p className="text-xs text-center">Cerca una città per iniziare</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-4 py-3 shrink-0"
          style={{ borderTop: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Dati:{' '}
              <a
                href="https://open-meteo.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline transition-colors duration-150"
                style={{ color: 'var(--accent)' }}
              >
                Open-Meteo
              </a>
            </span>
            <a
              href="https://github.com/ferrets6/chetempoera.it"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs transition-colors duration-150"
              style={{ color: 'var(--text-muted)' }}
              title="GitHub"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
              </svg>
              GitHub
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
