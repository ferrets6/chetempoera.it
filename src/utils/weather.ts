export type IconKey =
  | 'sunny'
  | 'mostly-sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'foggy'
  | 'drizzle'
  | 'rainy'
  | 'snowy'
  | 'showers'
  | 'snow-showers'
  | 'thunderstorm';

export interface WeatherCondition {
  label: string;
  iconKey: IconKey;
}

export function getWeatherCondition(code: number): WeatherCondition {
  if (code === 0) return { label: 'Cielo sereno', iconKey: 'sunny' };
  if (code === 1) return { label: 'Prevalentemente sereno', iconKey: 'mostly-sunny' };
  if (code === 2) return { label: 'Parzialmente nuvoloso', iconKey: 'partly-cloudy' };
  if (code === 3) return { label: 'Coperto', iconKey: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Nebbia', iconKey: 'foggy' };
  if (code >= 51 && code <= 57) return { label: 'Pioggerellina', iconKey: 'drizzle' };
  if (code >= 61 && code <= 67) return { label: 'Pioggia', iconKey: 'rainy' };
  if (code >= 71 && code <= 77) return { label: 'Neve', iconKey: 'snowy' };
  if (code >= 80 && code <= 82) return { label: 'Rovesci', iconKey: 'showers' };
  if (code >= 85 && code <= 86) return { label: 'Rovesci di neve', iconKey: 'snow-showers' };
  if (code >= 95 && code <= 99) return { label: 'Temporale', iconKey: 'thunderstorm' };
  return { label: 'Variabile', iconKey: 'cloudy' };
}

export function getWindDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(degrees / 45) % 8];
}

export function getTempAccuracy(actualMax: number, forecastMax: number): 'good' | 'ok' | 'bad' {
  const diff = Math.abs(actualMax - forecastMax);
  if (diff <= 2) return 'good';
  if (diff <= 5) return 'ok';
  return 'bad';
}

export function getPrecipAccuracy(actual: number, forecast: number): 'good' | 'ok' | 'bad' {
  // Both near zero = good
  if (actual < 0.5 && forecast < 0.5) return 'good';
  // One says rain, other doesn't
  if ((actual < 0.5) !== (forecast < 0.5)) return 'bad';
  const ratio = Math.max(actual, forecast) / Math.max(Math.min(actual, forecast), 0.1);
  if (ratio <= 2) return 'good';
  if (ratio <= 4) return 'ok';
  return 'bad';
}
