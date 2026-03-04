import type { DailyWeather, WeatherData } from '../types';

const ARCHIVE_BASE = 'https://archive-api.open-meteo.com/v1/archive';
const FORECAST_BASE = 'https://historical-forecast-api.open-meteo.com/v1/forecast';

const DAILY_VARS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'temperature_2m_mean',
  'precipitation_sum',
  'wind_speed_10m_max',
  'wind_direction_10m_dominant',
  'sunshine_duration',
].join(',');

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseDailyResponse(data: any): DailyWeather[] {
  const d = data.daily;
  return (d.time as string[]).map((date, i) => ({
    date,
    weatherCode: d.weather_code[i] ?? 0,
    tempMax: d.temperature_2m_max[i] ?? 0,
    tempMin: d.temperature_2m_min[i] ?? 0,
    tempMean: d.temperature_2m_mean[i] ?? 0,
    precipitationSum: d.precipitation_sum[i] ?? 0,
    windSpeedMax: d.wind_speed_10m_max[i] ?? 0,
    windDirectionDominant: d.wind_direction_10m_dominant[i] ?? 0,
    sunshineDurationHours: (d.sunshine_duration[i] ?? 0) / 3600,
  }));
}

async function fetchWeather(
  baseUrl: string,
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
): Promise<DailyWeather[]> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startDate,
    end_date: endDate,
    daily: DAILY_VARS,
    timezone: 'Europe/Rome',
  });

  const res = await fetch(`${baseUrl}?${params}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return parseDailyResponse(data);
}

export async function fetchHistoricalWeather(
  lat: number,
  lon: number,
  days: number = 7,
): Promise<WeatherData> {
  const endDate = new Date();
  endDate.setDate(endDate.getDate() - 1); // ieri (dati odierni potrebbero non essere disponibili)
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - (days - 1));

  const start = formatDate(startDate);
  const end = formatDate(endDate);

  // Il forecast storico è disponibile dal 2021 circa
  const canShowForecast = startDate.getFullYear() >= 2021;

  const [actual, forecast] = await Promise.all([
    fetchWeather(ARCHIVE_BASE, lat, lon, start, end),
    canShowForecast
      ? fetchWeather(FORECAST_BASE, lat, lon, start, end).catch(() => null)
      : Promise.resolve(null),
  ]);

  return { actual, forecast };
}
