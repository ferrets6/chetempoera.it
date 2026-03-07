import { useRef, useState, useCallback } from 'react';
import { fetchHourlyWeather } from '../api/openmeteo';
import type { HourlyData } from '../types';

export function useHourlyCache() {
  const cache = useRef<Map<string, HourlyData>>(new Map());
  const inFlight = useRef<Set<string>>(new Set());
  const [loadingDates, setLoadingDates] = useState<Set<string>>(new Set());

  const isLoading = useCallback((date: string) => loadingDates.has(date), [loadingDates]);

  const getHourly = useCallback((date: string): HourlyData | undefined => {
    return cache.current.get(date);
  }, []);

  const fetchAndCache = useCallback(async (
    date: string,
    lat: number,
    lon: number,
    timezone: string,
  ): Promise<HourlyData> => {
    // Return cached result immediately
    const cached = cache.current.get(date);
    if (cached) return cached;

    // Deduplicate in-flight requests
    if (inFlight.current.has(date)) {
      return new Promise((resolve) => {
        const interval = setInterval(() => {
          const result = cache.current.get(date);
          if (result) {
            clearInterval(interval);
            resolve(result);
          }
        }, 100);
      });
    }

    inFlight.current.add(date);
    setLoadingDates(prev => new Set(prev).add(date));

    try {
      const data = await fetchHourlyWeather(lat, lon, date, timezone);
      cache.current.set(date, data);
      return data;
    } finally {
      inFlight.current.delete(date);
      setLoadingDates(prev => {
        const next = new Set(prev);
        next.delete(date);
        return next;
      });
    }
  }, []);

  return { getHourly, fetchAndCache, isLoading };
}
