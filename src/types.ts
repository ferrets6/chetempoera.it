export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country_code: string;
  admin1?: string;
  admin2?: string;
  country: string;
  timezone: string;
}

export interface SavedLocation {
  id: string;
  name: string;
  admin1: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface DailyWeather {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  tempMean: number;
  precipitationSum: number;
  windSpeedMax: number;
  windDirectionDominant: number;
  sunshineDurationHours: number;
}

export interface WeatherData {
  actual: DailyWeather[];
  forecast: DailyWeather[] | null;
}

export type Theme = 'auto' | 'light' | 'dark';
