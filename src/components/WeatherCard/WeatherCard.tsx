import { useState, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Keyboard, A11y } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

import type { DailyWeather, HourlyData } from '../../types';
import { formatDate, isYesterday } from '../../utils/format';
import { getWeatherCondition } from '../../utils/weather';
import SummarySlide from './slides/SummarySlide';
import PrecipitationSlide from './slides/PrecipitationSlide';
import TemperatureSlide from './slides/TemperatureSlide';
import WindSlide from './slides/WindSlide';

interface Props {
  actual: DailyWeather;
  forecast?: DailyWeather;
  lat: number;
  lon: number;
  timezone: string;
  onNeedHourly: (date: string) => Promise<HourlyData>;
  getCachedHourly: (date: string) => HourlyData | undefined;
  isHourlyLoading: (date: string) => boolean;
}

const SLIDE_LABELS = ['Riepilogo', 'Precipitazioni', 'Temperatura', 'Vento'];

function SkeletonSlide() {
  return (
    <div className="flex flex-col gap-4 py-6 px-4">
      <div className="skeleton h-4 w-2/3 mx-auto" />
      <div className="skeleton h-32 w-full rounded-xl" />
      <div className="flex gap-3">
        <div className="skeleton h-12 flex-1 rounded-xl" />
        <div className="skeleton h-12 flex-1 rounded-xl" />
        <div className="skeleton h-12 flex-1 rounded-xl" />
      </div>
    </div>
  );
}

export default function WeatherCard({ actual, forecast, onNeedHourly, getCachedHourly, isHourlyLoading }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [swiperRef, setSwiperRef] = useState<SwiperType | null>(null);
  const { dayName, dayNum, monthName } = formatDate(actual.date);
  const condition = getWeatherCondition(actual.weatherCode);

  // Trigger hourly fetch when entering a data slide
  const handleSlideChange = useCallback((swiper: SwiperType) => {
    const idx = swiper.activeIndex;
    setActiveIndex(idx);

    if (idx >= 1) {
      const cached = getCachedHourly(actual.date);
      if (!cached && !isHourlyLoading(actual.date)) {
        onNeedHourly(actual.date);
      }
    }
  }, [actual.date, getCachedHourly, isHourlyLoading, onNeedHourly]);

  const hourlyData = getCachedHourly(actual.date);
  const loading = isHourlyLoading(actual.date);

  const isToday = isYesterday(actual.date);
  const dateLabel = isToday
    ? 'Ieri'
    : `${dayName} ${dayNum} ${monthName}`;

  return (
    <article
      data-section="weather-card"
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* ── Card header ── */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm capitalize" style={{ color: 'var(--text-primary)' }}>
            {dateLabel}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
            {condition.label}
          </span>
        </div>

        {/* Slide navigation dots + arrows (desktop) */}
        <div className="flex items-center gap-2">
          {/* Custom dots */}
          <div className="flex gap-1">
            {SLIDE_LABELS.map((label, i) => (
              <button
                key={label}
                onClick={() => swiperRef?.slideTo(i)}
                className="transition-all duration-200 rounded-full"
                style={{
                  width: i === activeIndex ? '20px' : '8px',
                  height: '8px',
                  background: i === activeIndex ? 'var(--accent)' : 'var(--border)',
                }}
                title={label}
                aria-label={`Vai a ${label}`}
              />
            ))}
          </div>

          {/* Prev/Next arrows (always visible — useful on desktop) */}
          <div className="flex gap-1 ml-1">
            <button
              onClick={() => swiperRef?.slidePrev()}
              disabled={activeIndex === 0}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 disabled:opacity-30"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              aria-label="Slide precedente"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15,18 9,12 15,6" />
              </svg>
            </button>
            <button
              onClick={() => swiperRef?.slideNext()}
              disabled={activeIndex === SLIDE_LABELS.length - 1}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 disabled:opacity-30"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              aria-label="Slide successiva"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9,18 15,12 9,6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* ── Swiper ── */}
      <Swiper
        modules={[Pagination, Navigation, Keyboard, A11y]}
        onSwiper={setSwiperRef}
        onSlideChange={handleSlideChange}
        keyboard={{ enabled: true }}
        grabCursor
        spaceBetween={0}
        slidesPerView={1}
        className="w-full"
        style={{ height: '219px' }}
      >
        {/* Slide 0: Summary */}
        <SwiperSlide>
          <SummarySlide actual={actual} forecast={forecast} />
        </SwiperSlide>

        {/* Slide 1: Precipitation */}
        <SwiperSlide>
          {loading ? <SkeletonSlide /> : hourlyData
            ? <PrecipitationSlide actual={hourlyData.actual} forecast={hourlyData.forecast ?? undefined} />
            : <SkeletonSlide />
          }
        </SwiperSlide>

        {/* Slide 2: Temperature */}
        <SwiperSlide>
          {loading ? <SkeletonSlide /> : hourlyData
            ? <TemperatureSlide actual={hourlyData.actual} forecast={hourlyData.forecast ?? undefined} />
            : <SkeletonSlide />
          }
        </SwiperSlide>

        {/* Slide 3: Wind */}
        <SwiperSlide>
          {loading ? <SkeletonSlide /> : hourlyData
            ? <WindSlide actual={hourlyData.actual} forecast={hourlyData.forecast ?? undefined} />
            : <SkeletonSlide />
          }
        </SwiperSlide>
      </Swiper>

      {/* ── Slide tab bar (bottom) ── */}
      <div
        className="flex"
        style={{ borderTop: '1px solid var(--border)' }}
      >
        {SLIDE_LABELS.map((label, i) => (
          <button
            key={label}
            onClick={() => swiperRef?.slideTo(i)}
            className="flex-1 py-2 text-xs font-medium transition-all duration-150"
            style={{
              color: i === activeIndex ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: i === activeIndex ? '2px solid var(--accent)' : '2px solid transparent',
              background: 'transparent',
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </article>
  );
}
