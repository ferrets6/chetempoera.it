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
}

const PERIOD_OPTIONS = [
  { label: '1g', days: 1 },
  { label: '7g', days: 7 },
  { label: '14g', days: 14 },
  { label: '30g', days: 30 },
];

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
  error?: string;
}

export default function SmartSearchBar({ onSearch, currentLocation, loading = false }: Props) {
  const [query, setQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState(7);
  // City autocomplete
  const [cityResults, setCityResults] = useState<GeocodingResult[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [searching, setSearching] = useState(false);
  // Inline hint
  const [hint, setHint] = useState<ParseHint | null>(null);
  // Advanced panel
  const [showAdvanced, setShowAdvanced] = useState(false);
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

  const yesterday = toInput(getYesterday());
  const minDate = '1990-01-01';

  // ── Compute inline hint (NLP queries only) ────────────────────────────────
  const computeHint = useCallback(async (q: string) => {
    if (!q.trim() || !containsDateKeywords(q)) { setHint(null); return; }
    const parsed = parseNaturalInput(q);

    if (parsed.error) { setHint({ type: 'error', error: parsed.error }); return; }
    if (!parsed.startDate) { setHint(null); return; }

    const dateLabel = formatDateHint(parsed.startDate, parsed.monthOnly);

    if (!parsed.cityQuery) {
      if (currentLocation) setHint({ type: 'date-only-with-city', dateLabel, cityName: currentLocation.name });
      else setHint({ type: 'date-only-no-city', dateLabel });
      return;
    }

    try {
      const results = await searchLocations(parsed.cityQuery);
      if (results.length > 0) {
        setHint({ type: 'ok', dateLabel, cityName: results[0].name, resolvedCity: results[0] });
      } else {
        setHint({ type: 'city-not-found', dateLabel, cityName: parsed.cityQuery });
      }
    } catch {
      setHint({ type: 'ok', dateLabel, cityName: parsed.cityQuery });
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
    const end = getYesterday(), start = getDefaultStart(selectedPeriod, end);
    onSearch({ location: toSaved(r), startDate: start, endDate: end, days: selectedPeriod });
    setQuery(''); setCityDropdown(false); setCityResults([]); setHint(null);
  }

  // ── Period change ─────────────────────────────────────────────────────────
  function handlePeriodChange(days: number) {
    setSelectedPeriod(days);
    const end = getYesterday(), start = getDefaultStart(days, end);
    setAdvEnd(toInput(end)); setAdvStart(toInput(start));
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
        else { setAdvCityQuery(query); setShowAdvanced(true); }
      } catch { setShowAdvanced(true); } finally { setSearching(false); }
      return;
    }

    const parsed = parseNaturalInput(query);

    if (parsed.error) { setHint({ type: 'error', error: parsed.error }); return; }
    if (!parsed.startDate) { setShowAdvanced(true); return; }

    let location: SavedLocation | null = null;

    if (!parsed.cityQuery) {
      location = currentLocation ?? null;
      if (!location) {
        setHint({ type: 'date-only-no-city', dateLabel: formatDateHint(parsed.startDate, parsed.monthOnly) });
        setShowAdvanced(true);
        setAdvStart(toInput(parsed.startDate));
        setAdvEnd(toInput(parsed.endDate ?? parsed.startDate));
        return;
      }
    } else {
      setSearching(true);
      try {
        const res = await searchLocations(parsed.cityQuery);
        if (res.length > 0) location = toSaved(res[0]);
        else {
          setAdvCityQuery(parsed.cityQuery);
          setAdvStart(toInput(parsed.startDate));
          setAdvEnd(toInput(parsed.endDate ?? parsed.startDate));
          setShowAdvanced(true);
          setHint({ type: 'city-not-found', cityName: parsed.cityQuery, dateLabel: formatDateHint(parsed.startDate, parsed.monthOnly) });
          return;
        }
      } catch { setShowAdvanced(true); return; } finally { setSearching(false); }
    }

    if (!location) return;
    const days = parsed.monthOnly
      ? Math.min(31, Math.round((parsed.endDate!.getTime() - parsed.startDate.getTime()) / 86400000) + 1)
      : selectedPeriod;

    onSearch({ location, startDate: parsed.startDate, endDate: parsed.endDate ?? parsed.startDate, days });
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
    const end = new Date(advEnd + 'T12:00:00');
    if (isNaN(start.getTime()) || isNaN(end.getTime())) { setAdvError('Date non valide'); return; }
    if (start < new Date('1990-01-01')) { setAdvError('La data minima è il 1° gennaio 1990.'); return; }
    const days = Math.min(31, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));
    onSearch({ location: advCity, startDate: start, endDate: end, days });
    setShowAdvanced(false); setQuery(''); setHint(null); setAdvError(null);
  }

  // ── Keyboard nav ──────────────────────────────────────────────────────────
  function handleKeyDown(e: React.KeyboardEvent) {
    if (!cityDropdown) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlighted(h => Math.min(h + 1, cityResults.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlighted(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Enter' && highlighted >= 0) { e.preventDefault(); handleCitySelect(cityResults[highlighted]); }
    else if (e.key === 'Escape') { setCityDropdown(false); setShowAdvanced(false); }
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

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div ref={containerRef} className="w-full max-w-2xl mx-auto">

      {/* ── Main form ── */}
      <form onSubmit={handleSubmit} className="relative">
        <div
          style={{ background: 'var(--bg-card)', border: '1.5px solid var(--border)', boxShadow: 'var(--shadow-md)' }}
          className="flex items-center rounded-2xl transition-all duration-200 focus-within:border-[var(--accent)]"
        >
          <span className="pl-3 pr-1.5 shrink-0" style={{ color: 'var(--text-muted)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleQueryChange}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (cityResults.length > 0 && !containsDateKeywords(query)) setCityDropdown(true); }}
            placeholder={currentLocation ? `${currentLocation.name} — o cerca "Roma ferragosto 2023"` : 'Città o "Roma 15 agosto 2023"…'}
            className="flex-1 py-2.5 px-1.5 bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)', caretColor: 'var(--accent)' }}
            autoComplete="off" spellCheck={false}
          />
          {(searching || loading) && (
            <span className="pr-2 shrink-0">
              <span className="block w-3.5 h-3.5 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
            </span>
          )}
          <button type="submit" className="m-1 px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-colors duration-150" style={{ background: 'var(--accent)', color: '#fff' }}>
            Cerca
          </button>
        </div>

        {/* City autocomplete */}
        {cityDropdown && cityResults.length > 0 && (
          <ul className="absolute left-0 right-0 top-full mt-2 rounded-xl overflow-hidden z-50 animate-dropdown"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }} role="listbox">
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

      {/* ── Inline parse hint ── */}
      {hint && (
        <div className="mt-1.5 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs animate-dropdown flex-wrap"
          style={{
            background: hint.type === 'error' ? 'var(--danger-bg)' : hint.type === 'city-not-found' ? 'var(--warning-bg)' : 'var(--accent-light)',
            color: hint.type === 'error' ? 'var(--danger)' : hint.type === 'city-not-found' ? 'var(--warning)' : 'var(--text-secondary)',
          }}>
          {hint.type === 'error' && <><span>❌</span><span>{hint.error}</span></>}
          {hint.type === 'ok' && (
            <>
              <span>📅</span><span className="font-medium">{hint.dateLabel}</span>
              <span style={{ opacity: 0.5 }}>·</span>
              <span>📍 {hint.cityName}</span>
              {hint.resolvedCity && (
                <button type="button" className="ml-auto font-semibold underline shrink-0" style={{ color: 'var(--accent)' }}
                  onMouseDown={() => {
                    const parsed = parseNaturalInput(query);
                    if (!parsed.startDate || !hint.resolvedCity) return;
                    onSearch({ location: toSaved(hint.resolvedCity), startDate: parsed.startDate, endDate: parsed.endDate ?? parsed.startDate, days: selectedPeriod });
                    setQuery(''); setHint(null);
                  }}>
                  Cerca subito →
                </button>
              )}
            </>
          )}
          {hint.type === 'date-only-with-city' && (
            <><span>📅</span><span className="font-medium">{hint.dateLabel}</span>
              <span style={{ opacity: 0.5 }}>·</span><span>📍 {hint.cityName} <span style={{ opacity: 0.6 }}>(attuale)</span></span></>
          )}
          {hint.type === 'date-only-no-city' && (
            <><span>📅</span><span className="font-medium">{hint.dateLabel}</span>
              <span style={{ opacity: 0.5 }}>·</span><span>📍 Aggiungi la città</span></>
          )}
          {hint.type === 'city-not-found' && (
            <><span>⚠️</span><span>"{hint.cityName}" non trovata</span>
              <button type="button" className="underline ml-1" onMouseDown={() => setShowAdvanced(true)}>ricerca avanzata</button></>
          )}
        </div>
      )}

      {/* ── Period + Advanced toggle ── */}
      <div className="flex items-center gap-2 mt-2 justify-center flex-wrap">
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Periodo:</span>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
          {PERIOD_OPTIONS.map(opt => (
            <button key={opt.days} type="button" onClick={() => handlePeriodChange(opt.days)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150"
              style={{ background: selectedPeriod === opt.days ? 'var(--accent)' : 'transparent', color: selectedPeriod === opt.days ? '#fff' : 'var(--text-secondary)' }}>
              {opt.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setShowAdvanced(v => !v)}
          className="text-xs px-2 py-1 rounded-lg transition-colors duration-150"
          style={{ color: showAdvanced ? 'var(--accent)' : 'var(--text-muted)', background: showAdvanced ? 'var(--accent-light)' : 'transparent' }}>
          {showAdvanced ? '✕ chiudi' : '+ avanzata'}
        </button>
      </div>

      {/* ── Advanced search panel ── */}
      {showAdvanced && (
        <form onSubmit={handleAdvSubmit}
          className="mt-3 p-4 rounded-2xl animate-dropdown"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Ricerca avanzata</p>
            <button type="button" onClick={() => { setShowAdvanced(false); setAdvError(null); }}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-xs transition-colors"
              style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }} aria-label="Chiudi">✕</button>
          </div>

          <div className="flex flex-col gap-3">
            {/* City */}
            <div className="relative">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Città</label>
              <input type="text" value={advCityQuery} onChange={handleAdvCityChange}
                onFocus={() => { if (advCityResults.length > 0) setAdvCityDropdown(true); }}
                placeholder="Es. Roma, Milano…"
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                autoComplete="off" />
              {advCityDropdown && advCityResults.length > 0 && (
                <ul className="absolute left-0 right-0 top-full mt-1 rounded-xl overflow-hidden z-50 animate-dropdown"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}>
                  {advCityResults.slice(0, 5).map((r, i) => (
                    <li key={r.id} onMouseDown={() => handleAdvCitySelect(r)}
                      className="flex items-center justify-between px-3 py-2 cursor-pointer text-sm"
                      style={{ color: 'var(--text-primary)', borderBottom: i < Math.min(advCityResults.length, 5) - 1 ? '1px solid var(--border)' : 'none' }}>
                      <span className="font-medium">{r.name}</span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{r.admin1}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Date range */}
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Dal</label>
                <input type="date" value={advStart} min={minDate} max={advEnd || yesterday}
                  onChange={e => setAdvStart(e.target.value)}
                  className="date-input w-full px-3 py-2 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Al</label>
                <input type="date" value={advEnd} min={advStart || minDate} max={yesterday}
                  onChange={e => setAdvEnd(e.target.value)}
                  className="date-input w-full px-3 py-2 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              </div>
            </div>

            {advError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{advError}</p>}

            <button type="submit" className="w-full py-2 rounded-xl text-sm font-medium transition-colors"
              style={{ background: 'var(--accent)', color: '#fff' }}>Cerca</button>
          </div>
        </form>
      )}
    </div>
  );
}
