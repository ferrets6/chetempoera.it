import type { GeocodingResult } from '../types';

const BASE = 'https://geocoding-api.open-meteo.com/v1/search';

export async function searchLocations(query: string): Promise<GeocodingResult[]> {
  if (!query || query.length < 2) return [];

  const params = new URLSearchParams({
    name: query,
    count: '10',
    language: 'it',
    format: 'json',
    country_id: 'IT',
  });

  const res = await fetch(`${BASE}?${params}`);
  if (!res.ok) throw new Error('Geocoding API error');

  const data = await res.json();
  return (data.results ?? []) as GeocodingResult[];
}
