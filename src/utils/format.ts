export function formatDate(dateStr: string): { dayName: string; dayNum: number; monthName: string } {
  // Use noon to avoid timezone edge cases
  const date = new Date(dateStr + 'T12:00:00');
  const dayName = date.toLocaleDateString('it-IT', { weekday: 'long' });
  return {
    dayName: dayName.charAt(0).toUpperCase() + dayName.slice(1),
    dayNum: date.getDate(),
    monthName: date.toLocaleDateString('it-IT', { month: 'long' }),
  };
}

export function isYesterday(dateStr: string): boolean {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return dateStr === yesterday.toISOString().split('T')[0];
}

export function roundTemp(t: number): string {
  return `${Math.round(t)}°`;
}

export function formatPrecip(mm: number): string {
  if (mm < 0.1) return '0 mm';
  return `${mm.toFixed(1)} mm`;
}

export function formatWind(kmh: number): string {
  return `${Math.round(kmh)} km/h`;
}

export function formatSunshine(hours: number): string {
  if (hours < 0.5) return '< 1h';
  return `${hours.toFixed(1)}h`;
}
