import { useState, useRef, useEffect, useCallback } from 'react';
import type { GeocodingResult, SavedLocation } from '../../types';
import { searchLocations } from '../../api/geocoding';
import { parseNaturalInput, containsDateKeywords, formatDateHint } from '../../utils/nlp';

export interface SearchParams {
  location: SavedLocation;
  startDate: Date;
  endDate: Date;
  days: number;
}

interface Props {
  onSearch: (params: SearchParams) => void;
  currentLocation?: SavedLocation | null;
  loading?: boolean;
  /** Current active search state (from App), used to pre-populate the advanced modal */
  activeSearch?: { startDate: Date; endDate: Date; days: number };
}

const PERIOD_OPTIONS = [
  { label: '1g',  days: 1  },
  { label: '7g',  days: 7  },
  { label: '14g', days: 14 },
  { label: '30g', days: 30 },
];
const STANDARD_PERIODS = new Set(PERIOD_OPTIONS.map(o => o.days));

function toSaved(r: GeocodingResult): SavedLocation {
  return {
    id: `${r.latitude.toFixed(4)}_${r.longitude.toFixed(4)}`,
    name: r.name, admin1: r.admin1 ?? '',
    latitude: r.latitude, longitude: r.longitude, timezone: r.timezone,
  };
}

function getYesterday(): Date { const d = new Date(); d.setDate(d.getDate() - 1); return d; }
function toInput(d: Date): string { return d.toISOString().split('T')[0]; }
function getDefaultStart(days: number, end: Date): Date { const d = new Date(end); d.setDate(d.getDate() - (days - 1)); return d; }

// ─── Inline parse hint ───────────────────────────────────────────────────────
type HintType = 'ok' | 'date-only-with-city' | 'date-only-no-city' | 'city-not-found' | 'error';
interface ParseHint {
  type: HintType;
  dateLabel?: string;
  cityName?: string;
  resolvedCity?: GeocodingResult;
  parsedStart?: Date;
  parsedEnd?: Date;
  monthOnly?: boolean;
  error?: string;
}

interface SnackbarData {
  message: string;
  action?: { label: string; onAction: () => void };
}

export default function SmartSearchBar({ onSearch, currentLocation, loading = false, activeSearch }: Props) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  // null = custom NLP date, no period highlighted
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(7);
  // City autocomplete
  const [cityResults, setCityResults] = useState<GeocodingResult[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [searching, setSearching] = useState(false);
  // Inline hint (NLP preview)
  const [hint, setHint] = useState<ParseHint | null>(null);
  // Snackbar
  const [snackbar, setSnackbar] = useState<SnackbarData | null>(null);
  // Advanced modal
  const [modalOpen, setModalOpen] = useState(false);
  const [advCity, setAdvCity] = useState<SavedLocation | null>(null);
  const [advCityQuery, setAdvCityQuery] = useState('');
  const [advCityResults, setAdvCityResults] = useState<GeocodingResult[]>([]);
  const [advCityDropdown, setAdvCityDropdown] = useState(false);
  const [advStart, setAdvStart] = useState(toInput(getDefaultStart(7, getYesterday())));
  const [advEnd, setAdvEnd] = useState(toInput(getYesterday()));
  const [advError, setAdvError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hintRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const advRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const snackbarTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const yesterday = toInput(getYesterday());
  const minDate = '1990-01-01';

  // Sync selectedPeriod when activeSearch changes (e.g. sidebar location change)
  useEffect(() => {
    if (!activeSearch) return;
    if (STANDARD_PERIODS.has(activeSearch.days)) {
      setSelectedPeriod(activeSearch.days);
    }
    // don't reset to null here — period stays highlighted unless NLP run
  }, [activeSearch]);

  // ── Open advanced modal, pre-populated ───────────────────────────────────
  const openAdvancedModal = useCallback((prefill?: { cityQuery?: string; start?: string; end?: string }) => {
    // Dates: from prefill → activeSearch → defaults
    const end = prefill?.end
      ?? (activeSearch ? toInput(activeSearch.endDate) : toInput(getYesterday()));
    const start = prefill?.start
      ?? (activeSearch ? toInput(activeSearch.startDate) : toInput(getDefaultStart(selectedPeriod ?? 7, getYesterday())));

    setAdvStart(start);
    setAdvEnd(end);
    setAdvError(null);

    if (prefill?.cityQuery) {
      setAdvCityQuery(prefill.cityQuery);
      setAdvCity(null);
      clearTimeout(advRef.current);
      advRef.current = setTimeout(async () => {
        try {
          const res = await searchLocations(prefill.cityQuery!);
          setAdvCityResults(res);
          if (res.length > 0) setAdvCityDropdown(true);
        } catch { /* ignore */ }
      }, 100);
    } else if (currentLocation) {
      setAdvCity(currentLocation);
      setAdvCityQuery(currentLocation.name);
      setAdvCityResults([]);
      setAdvCityDropdown(false);
    }

    setModalOpen(true);
  }, [activeSearch, currentLocation, selectedPeriod]);

  // ── Snackbar ─────────────────────────────────────────────────────────────
  const showSnackbar = useCallback((message: string, prefill?: { cityQuery?: string; start?: string; end?: string }) => {
    clearTimeout(snackbarTimerRef.current);
    setSnackbar({
      message,
      action: {
        label: 'RETTIFICA',
        onAction: () => { setSnackbar(null); openAdvancedModal(prefill); },
      },
    });
    snackbarTimerRef.current = setTimeout(() => setSnackbar(null), 6000);
  }, [openAdvancedModal]);

  // ── Compute inline hint (NLP queries only) ────────────────────────────────
  const computeHint = useCallback(async (q: string) => {
    if (!q.trim() || !containsDateKeywords(q)) { setHint(null); return; }
    const parsed = parseNaturalInput(q);

    if (parsed.error) { setHint({ type: 'error', error: parsed.error }); return; }
    if (!parsed.startDate) { setHint(null); return; }

    const dateLabel = formatDateHint(parsed.startDate, parsed.monthOnly);

    if (!parsed.cityQuery) {
      if (currentLocation) {
        setHint({ type: 'date-only-with-city', dateLabel, cityName: currentLocation.name, parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate, monthOnly: parsed.monthOnly });
      } else {
        setHint({ type: 'date-only-no-city', dateLabel, parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate });
      }
      return;
    }

    try {
      const results = await searchLocations(parsed.cityQuery);
      if (results.length > 0) {
        setHint({ type: 'ok', dateLabel, cityName: results[0].name, resolvedCity: results[0], parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate, monthOnly: parsed.monthOnly });
      } else {
        setHint({ type: 'city-not-found', dateLabel, cityName: parsed.cityQuery, parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate });
      }
    } catch {
      setHint({ type: 'ok', dateLabel, cityName: parsed.cityQuery, parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate });
    }
  }, [currentLocation]);

  // ── Handle input change ────────────────────────────────────────────────────
  function handleQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    const isNLP = containsDateKeywords(q);

    if (!isNLP && q.length >= 2) {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setSearching(true);
        try {
          const res = await searchLocations(q);
          setCityResults(res); setCityDropdown(res.length > 0); setHighlighted(-1);
        } catch { setCityResults([]); } finally { setSearching(false); }
      }, 300);
    } else {
      setCityDropdown(false); setCityResults([]);
    }

    clearTimeout(hintRef.current);
    hintRef.current = setTimeout(() => computeHint(q), 400);
  }

  // ── Select from city autocomplete ─────────────────────────────────────────
  function handleCitySelect(r: GeocodingResult) {
    const end = getYesterday(), start = getDefaultStart(selectedPeriod ?? 7, end);
    onSearch({ location: toSaved(r), startDate: start, endDate: end, days: selectedPeriod ?? 7 });
    setQuery(''); setCityDropdown(false); setCityResults([]); setHint(null);
  }

  // ── Period change ─────────────────────────────────────────────────────────
  function handlePeriodChange(days: number) {
    setSelectedPeriod(days);
    const end = getYesterday(), start = getDefaultStart(days, end);
    if (currentLocation) onSearch({ location: currentLocation, startDate: start, endDate: end, days });
  }

  // ── Main submit ───────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    const isNLP = containsDateKeywords(query);

    // Pure city name
    if (!isNLP) {
      setSearching(true);
      try {
        const res = await searchLocations(query);
        if (res.length > 0) handleCitySelect(res[0]);
        else showSnackbar(`"${query}" non trovata.`, { cityQuery: query });
      } catch { showSnackbar('Errore di rete. Prova con la ricerca avanzata.'); }
      finally { setSearching(false); }
      return;
    }

    const parsed = parseNaturalInput(query);

    if (parsed.error) { setHint({ type: 'error', error: parsed.error }); return; }
    if (!parsed.startDate) {
      showSnackbar('Non ho riconosciuto la data. Inseriscila manualmente.');
      return;
    }

    let location: SavedLocation | null = null;

    if (!parsed.cityQuery) {
      location = currentLocation ?? null;
      if (!location) {
        const dateLabel = formatDateHint(parsed.startDate, parsed.monthOnly);
        setHint({ type: 'date-only-no-city', dateLabel, parsedStart: parsed.startDate, parsedEnd: parsed.endDate ?? parsed.startDate });
        showSnackbar('Aggiungi la città per completare la ricerca.', {
          start: toInput(parsed.startDate),
          end: toInput(parsed.endDate ?? parsed.startDate),
        });
        return;
      }
    } else {
      setSearching(true);
      try {
        const res = await searchLocations(parsed.cityQuery);
        if (res.length > 0) {
          location = toSaved(res[0]);
        } else {
          showSnackbar(`Città "${parsed.cityQuery}" non trovata.`, {
            cityQuery: parsed.cityQuery,
            start: toInput(parsed.startDate),
            end: toInput(parsed.endDate ?? parsed.startDate),
          });
          return;
        }
      } catch {
        showSnackbar('Errore di rete. Prova con la ricerca avanzata.');
        return;
      } finally { setSearching(false); }
    }

    if (!location) return;
    const days = parsed.monthOnly
      ? Math.min(31, Math.round((parsed.endDate!.getTime() - parsed.startDate.getTime()) / 86400000) + 1)
      : Math.round((( parsed.endDate ?? parsed.startDate).getTime() - parsed.startDate.getTime()) / 86400000) + 1;

    onSearch({ location, startDate: parsed.startDate, endDate: parsed.endDate ?? parsed.startDate, days });
    setSelectedPeriod(null); // NLP search → deselect period
    setQuery(''); setHint(null);
  }

  // ── Advanced city search ──────────────────────────────────────────────────
  function handleAdvCityChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setAdvCityQuery(q); setAdvCity(null);
    clearTimeout(advRef.current);
    advRef.current = setTimeout(async () => {
      if (q.length < 2) { setAdvCityResults([]); return; }
      try { const res = await searchLocations(q); setAdvCityResults(res); setAdvCityDropdown(res.length > 0); }
      catch { setAdvCityResults([]); }
    }, 300);
  }

  function handleAdvCitySelect(r: GeocodingResult) {
    setAdvCity(toSaved(r)); setAdvCityQuery(r.name); setAdvCityDropdown(false);
  }

  function handleAdvSubmit(e: React.FormEvent) {
    e.preventDefault(); setAdvError(null);
    if (!advCity) { setAdvError("Seleziona una città dall'elenco"); return; }
    const start = new Date(advStart + 'T12:00:00');
    const end   = new Date(advEnd   + 'T12:00:00');
    if (isNaN(start.getTime()) || isNaN(end.getTime())) { setAdvError('Date non valide'); return; }
    if (start < new Date('1990-01-01')) { setAdvError('La data minima è il 1° gennaio 1990.'); return; }
    const days = Math.min(31, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));
    onSearch({ location: advCity, startDate: start, endDate: end, days });
    setSelectedPeriod(STANDARD_PERIODS.has(days) ? days : null);
    setModalOpen(false); setQuery(''); setHint(null); setAdvError(null);
  }

  // ── Keyboard nav ──────────────────────────────────────────────────────────
  function handleKeyDown(e: React.KeyboardEvent) {
    if (cityDropdown) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setHighlighted(h => Math.min(h + 1, cityResults.length - 1)); return; }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setHighlighted(h => Math.max(h - 1, 0)); return; }
      if (e.key === 'Enter' && highlighted >= 0) { e.preventDefault(); handleCitySelect(cityResults[highlighted]); return; }
    }
    if (e.key === 'Escape') { setCityDropdown(false); setModalOpen(false); }
  }

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setCityDropdown(false); setAdvCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const showCityChip = !isFocused && !query && !!currentLocation;

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div data-section="search-bar" ref={containerRef} className="w-full max-w-2xl mx-auto">

      {/* ── Main form ── */}
      <form onSubmit={handleSubmit} className="relative">
        <div
          className="flex items-center rounded-2xl transition-colors duration-200"
          style={{
            background: 'var(--bg-card)',
            border: `1.5px solid ${isFocused ? 'var(--accent)' : 'var(--border)'}`,
            boxShadow: 'var(--shadow-md)',
          }}
        >
          {/* Input / city chip area */}
          <div className="relative flex-1 flex items-center min-w-0">
            {showCityChip && (
              <span
                className="absolute inset-0 flex items-center pl-3 text-sm font-semibold pointer-events-none truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentLocation!.name}
              </span>
            )}
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                setIsFocused(true);
                if (cityResults.length > 0 && !containsDateKeywords(query)) setCityDropdown(true);
              }}
              onBlur={() => setIsFocused(false)}
              placeholder={
                showCityChip
                  ? ''
                  : currentLocation
                    ? 'Cerca (es. ferragosto 2023, agosto 2024…)'
                    : 'Città o data (es. Roma ferragosto 2023)'
              }
              className="w-full py-2.5 pl-3 pr-1 bg-transparent text-sm outline-none"
              style={{
                color: 'var(--text-primary)',
                caretColor: 'var(--accent)',
                opacity: showCityChip ? 0 : 1,
                outline: 'none',
              }}
              autoComplete="off" spellCheck={false}
            />
          </div>

          {/* Submit: lens icon (with spinner when loading) */}
          <button
            type="submit"
            className="m-1.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-150"
            style={{ background: 'var(--accent)', color: '#fff' }}
            aria-label="Cerca"
          >
            {(searching || loading)
              ? <span className="block w-3.5 h-3.5 border-2 rounded-full animate-spin" style={{ borderColor: 'rgba(255,255,255,0.4)', borderTopColor: '#fff' }} />
              : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
              )
            }
          </button>
        </div>

        {/* City autocomplete */}
        {cityDropdown && cityResults.length > 0 && (
          <ul
            className="absolute left-0 right-0 top-full mt-2 rounded-xl overflow-hidden z-50 animate-dropdown"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
            role="listbox"
          >
            {cityResults.map((r, i) => (
              <li key={r.id} role="option" aria-selected={i === highlighted}
                onMouseDown={() => handleCitySelect(r)} onMouseEnter={() => setHighlighted(i)}
                className="flex items-center justify-between px-3 py-2.5 cursor-pointer text-sm transition-colors duration-100"
                style={{ background: i === highlighted ? 'var(--accent-light)' : 'transparent', color: 'var(--text-primary)', borderBottom: i < cityResults.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <span className="font-medium">{r.name}</span>
                <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{r.admin1 || r.country}</span>
              </li>
            ))}
          </ul>
        )}
      </form>

      {/* ── Inline parse hint (NLP preview, clickable → opens modal) ── */}
      {hint && (
        <div
          className="mt-1.5 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs animate-dropdown flex-wrap"
          style={{
            background: hint.type === 'error' ? 'var(--danger-bg)' : hint.type === 'city-not-found' ? 'var(--warning-bg)' : 'var(--accent-light)',
            color: hint.type === 'error' ? 'var(--danger)' : hint.type === 'city-not-found' ? 'var(--warning)' : 'var(--text-secondary)',
          }}
        >
          {hint.type === 'error' && <><span>❌</span><span>{hint.error}</span></>}

          {(hint.type === 'ok' || hint.type === 'date-only-with-city' || hint.type === 'date-only-no-city' || hint.type === 'city-not-found') && (
            <>
              <span>📅</span>
              {/* Clickable date → opens modal prefilled */}
              <button
                type="button"
                className="font-medium underline decoration-dotted"
                style={{ color: 'inherit' }}
                onMouseDown={() => openAdvancedModal({
                  cityQuery: hint.resolvedCity ? undefined : hint.cityName ?? undefined,
                  start: hint.parsedStart ? toInput(hint.parsedStart) : undefined,
                  end: hint.parsedEnd ? toInput(hint.parsedEnd) : undefined,
                })}
              >
                {hint.dateLabel}
              </button>

              <span style={{ opacity: 0.5 }}>·</span>
              <span>📍</span>

              {/* Clickable city → opens modal prefilled */}
              {hint.cityName && (
                <button
                  type="button"
                  className="underline decoration-dotted"
                  style={{ color: 'inherit' }}
                  onMouseDown={() => openAdvancedModal({
                    cityQuery: hint.type === 'city-not-found' ? hint.cityName : undefined,
                    start: hint.parsedStart ? toInput(hint.parsedStart) : undefined,
                    end: hint.parsedEnd ? toInput(hint.parsedEnd) : undefined,
                  })}
                >
                  {hint.cityName}
                  {hint.type === 'date-only-with-city' && <span style={{ opacity: 0.6 }}> (attuale)</span>}
                  {hint.type === 'city-not-found' && <span style={{ opacity: 0.7 }}> — non trovata</span>}
                </button>
              )}
              {hint.type === 'date-only-no-city' && (
                <button
                  type="button"
                  className="underline decoration-dotted"
                  style={{ color: 'inherit', opacity: 0.7 }}
                  onMouseDown={() => openAdvancedModal({ start: hint.parsedStart ? toInput(hint.parsedStart) : undefined, end: hint.parsedEnd ? toInput(hint.parsedEnd) : undefined })}
                >
                  aggiungi città
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Period selector ── */}
      <div data-section="period-selector" className="flex items-center gap-2 mt-2 justify-center flex-wrap">
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Periodo:</span>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
          {PERIOD_OPTIONS.map(opt => (
            <button
              key={opt.days}
              type="button"
              onClick={() => handlePeriodChange(opt.days)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150"
              style={{
                background: selectedPeriod === opt.days ? 'var(--accent)' : 'transparent',
                color: selectedPeriod === opt.days ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => openAdvancedModal()}
          className="text-xs px-2 py-1 rounded-lg transition-colors duration-150"
          style={{ color: 'var(--text-muted)', background: 'transparent' }}
        >
          + avanzata
        </button>
      </div>

      {/* ── Snackbar (fixed bottom) ── */}
      {snackbar && (
        <div
          data-section="snackbar"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto sm:min-w-[280px] sm:max-w-sm z-[90] animate-dropdown"
        >
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-2xl"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
          >
            <span className="flex-1 text-sm" style={{ color: 'var(--text-secondary)' }}>{snackbar.message}</span>
            {snackbar.action && (
              <button
                onClick={snackbar.action.onAction}
                className="text-xs font-bold uppercase tracking-wide shrink-0"
                style={{ color: 'var(--accent)' }}
              >
                {snackbar.action.label}
              </button>
            )}
            <button
              onClick={() => setSnackbar(null)}
              className="shrink-0 w-5 h-5 flex items-center justify-center rounded-md"
              style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }}
              aria-label="Chiudi"
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ── Advanced search modal ── */}
      {modalOpen && (
        <div
          data-section="advanced-modal"
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={e => { if (e.target === e.currentTarget) { setModalOpen(false); setAdvError(null); } }}
        >
          <div
            className="w-full sm:w-[400px] rounded-t-3xl sm:rounded-2xl"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
          >
            <div className="flex items-center justify-between px-5 pt-5 pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Ricerca avanzata</h2>
              <button
                onClick={() => { setModalOpen(false); setAdvError(null); }}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }}
                aria-label="Chiudi"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <form onSubmit={handleAdvSubmit} className="px-5 py-4 flex flex-col gap-4">
              {/* City */}
              <div className="relative">
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Città</label>
                <input
                  type="text"
                  value={advCityQuery}
                  onChange={handleAdvCityChange}
                  onFocus={() => { if (advCityResults.length > 0) setAdvCityDropdown(true); }}
                  placeholder="Es. Roma, Milano…"
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                  autoComplete="off"
                />
                {advCityDropdown && advCityResults.length > 0 && (
                  <ul className="absolute left-0 right-0 top-full mt-1 rounded-xl overflow-hidden z-50 animate-dropdown"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}>
                    {advCityResults.slice(0, 5).map((r, i) => (
                      <li key={r.id} onMouseDown={() => handleAdvCitySelect(r)}
                        className="flex items-center justify-between px-3 py-2.5 cursor-pointer text-sm"
                        style={{ color: 'var(--text-primary)', borderBottom: i < Math.min(advCityResults.length, 5) - 1 ? '1px solid var(--border)' : 'none' }}>
                        <span className="font-medium">{r.name}</span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{r.admin1}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Date range */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Dal</label>
                  <input type="date" value={advStart} min={minDate} max={advEnd || yesterday}
                    onChange={e => setAdvStart(e.target.value)}
                    className="date-input w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Al</label>
                  <input type="date" value={advEnd} min={advStart || minDate} max={yesterday}
                    onChange={e => setAdvEnd(e.target.value)}
                    className="date-input w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
                </div>
              </div>

              {advError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{advError}</p>}

              <button type="submit" className="w-full py-2.5 rounded-xl text-sm font-semibold transition-colors"
                style={{ background: 'var(--accent)', color: '#fff' }}>
                Cerca
              </button>

              <div className="pb-safe sm:hidden" />
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
