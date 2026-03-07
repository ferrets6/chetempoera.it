import type { DailyWeather, WeatherData, HourlyWeather, HourlyData } from '../types';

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

const HOURLY_VARS = [
  'temperature_2m',
  'precipitation',
  'precipitation_probability',
  'wind_speed_10m',
  'wind_direction_10m',
  'weather_code',
].join(',');

export function formatDate(date: Date): string {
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseHourlyResponse(data: any): HourlyWeather {
  const h = data.hourly;
  return {
    time: h.time as string[],
    temperature2m: h.temperature_2m as number[],
    precipitation: h.precipitation as number[],
    precipitationProbability: (h.precipitation_probability ?? h.time.map(() => 0)) as number[],
    windSpeed10m: h.wind_speed_10m as number[],
    windDirection10m: h.wind_direction_10m as number[],
    weatherCode: (h.weather_code ?? h.time.map(() => 0)) as number[],
  };
}

async function fetchDailyWeather(
  baseUrl: string,
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
  timezone: string,
): Promise<DailyWeather[]> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startDate,
    end_date: endDate,
    daily: DAILY_VARS,
    timezone,
  });

  const res = await fetch(`${baseUrl}?${params}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return parseDailyResponse(data);
}

async function fetchHourlyFromApi(
  baseUrl: string,
  lat: number,
  lon: number,
  date: string,
  timezone: string,
): Promise<HourlyWeather> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: date,
    end_date: date,
    hourly: HOURLY_VARS,
    timezone,
  });

  const res = await fetch(`${baseUrl}?${params}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return parseHourlyResponse(data);
}

export async function fetchHistoricalWeather(
  lat: number,
  lon: number,
  days: number = 7,
  timezone: string = 'Europe/Rome',
  startDateOverride?: Date,
  endDateOverride?: Date,
): Promise<WeatherData> {
  const endDate = endDateOverride ?? (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d;
  })();

  const startDate = startDateOverride ?? (() => {
    const d = new Date(endDate);
    d.setDate(d.getDate() - (days - 1));
    return d;
  })();

  const start = formatDate(startDate);
  const end = formatDate(endDate);

  const canShowForecast = startDate.getFullYear() >= 2021;

  const [actual, forecast] = await Promise.all([
    fetchDailyWeather(ARCHIVE_BASE, lat, lon, start, end, timezone),
    canShowForecast
      ? fetchDailyWeather(FORECAST_BASE, lat, lon, start, end, timezone).catch(() => null)
      : Promise.resolve(null),
  ]);

  return { actual, forecast };
}

export async function fetchHourlyWeather(
  lat: number,
  lon: number,
  date: string,
  timezone: string = 'Europe/Rome',
): Promise<HourlyData> {
  const year = parseInt(date.slice(0, 4), 10);
  const canShowForecast = year >= 2021;

  const [actual, forecast] = await Promise.all([
    fetchHourlyFromApi(ARCHIVE_BASE, lat, lon, date, timezone),
    canShowForecast
      ? fetchHourlyFromApi(FORECAST_BASE, lat, lon, date, timezone).catch(() => null)
      : Promise.resolve(null),
  ]);

  return { actual, forecast };
}
