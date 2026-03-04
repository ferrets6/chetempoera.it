import { useState, useRef, useEffect, useCallback } from 'react';
import type { GeocodingResult, SavedLocation } from '../../types';
import { searchLocations } from '../../api/geocoding';
import './SearchBar.css';

interface Props {
  onSelect: (location: SavedLocation) => void;
  initialValue?: string;
}

function toSavedLocation(r: GeocodingResult): SavedLocation {
  return {
    id: `${r.latitude.toFixed(4)}_${r.longitude.toFixed(4)}`,
    name: r.name,
    admin1: r.admin1 ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  };
}

export default function SearchBar({ onSelect, initialValue = '' }: Props) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await searchLocations(q);
      setResults(res);
      setOpen(res.length > 0);
      setHighlighted(-1);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(q), 300);
  }

  function handleSelect(result: GeocodingResult) {
    setQuery(result.name);
    setOpen(false);
    setResults([]);
    onSelect(toSavedLocation(result));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault();
      handleSelect(results[highlighted]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  // Close on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="search-bar" ref={containerRef}>
      <div className={`search-bar__input-wrap ${loading ? 'search-bar__input-wrap--loading' : ''}`}>
        <span className="search-bar__icon" aria-hidden>⌕</span>
        <input
          ref={inputRef}
          id="city-search"
          name="city-search"
          type="text"
          className="search-bar__input"
          placeholder="Cerca una città italiana…"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={(e) => {
            e.currentTarget.select();
            if (results.length > 0) setOpen(true);
          }}
          autoComplete="off"
          spellCheck={false}
          aria-label="Cerca città"
          aria-autocomplete="list"
          aria-expanded={open}
        />
        {loading && <span className="search-bar__spinner" aria-hidden />}
      </div>

      {open && results.length > 0 && (
        <ul className="search-bar__dropdown" role="listbox">
          {results.map((r, i) => (
            <li
              key={r.id}
              className={`search-bar__option ${i === highlighted ? 'search-bar__option--highlighted' : ''}`}
              role="option"
              aria-selected={i === highlighted}
              onMouseDown={() => handleSelect(r)}
              onMouseEnter={() => setHighlighted(i)}
            >
              <span className="search-bar__option-name">{r.name}</span>
              <span className="search-bar__option-meta">
                {r.admin1 ? `${r.admin1}` : r.country}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
