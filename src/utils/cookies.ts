import type { SavedLocation, Theme } from '../types';

const EXPIRY_DAYS = 365;

function setCookie(name: string, value: string, days = EXPIRY_DAYS): void {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const match = document.cookie
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function deleteCookie(name: string): void {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
}

export function getDefaultLocation(): SavedLocation | null {
  const raw = getCookie('default_location');
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function setDefaultLocation(location: SavedLocation | null): void {
  if (location) setCookie('default_location', JSON.stringify(location));
  else deleteCookie('default_location');
}

export function getFavorites(): SavedLocation[] {
  const raw = getCookie('favorites');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

export function setFavorites(favorites: SavedLocation[]): void {
  setCookie('favorites', JSON.stringify(favorites));
}

export function getTheme(): Theme {
  return (getCookie('theme') as Theme) || 'auto';
}

export function saveTheme(theme: Theme): void {
  setCookie('theme', theme);
}

export function getHistory(): SavedLocation[] {
  const raw = getCookie('history');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

export function setHistory(history: SavedLocation[]): void {
  setCookie('history', JSON.stringify(history));
}
