import type { IconKey } from '../../utils/weather';

interface Props {
  iconKey: IconKey;
  size?: number;
  className?: string;
}

export default function WeatherIcon({ iconKey, size = 48, className }: Props) {
  const s = size;
  const props = { width: s, height: s, viewBox: '0 0 48 48', fill: 'none', className };

  switch (iconKey) {
    case 'sunny':
      return (
        <svg {...props} aria-label="Soleggiato">
          <circle cx="24" cy="24" r="9" fill="#F59E0B" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => (
            <line
              key={angle}
              x1="24" y1="24"
              x2={24 + 16 * Math.cos((angle * Math.PI) / 180)}
              y2={24 + 16 * Math.sin((angle * Math.PI) / 180)}
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
        </svg>
      );

    case 'mostly-sunny':
      return (
        <svg {...props} aria-label="Prevalentemente soleggiato">
          <circle cx="20" cy="20" r="8" fill="#F59E0B" />
          {[0, 60, 120, 180, 240, 300].map(angle => (
            <line
              key={angle}
              x1="20" y1="20"
              x2={20 + 13 * Math.cos((angle * Math.PI) / 180)}
              y2={20 + 13 * Math.sin((angle * Math.PI) / 180)}
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}
          <ellipse cx="30" cy="32" rx="11" ry="7" fill="var(--color-cloudy)" opacity="0.6" />
          <ellipse cx="24" cy="34" rx="9" ry="6" fill="var(--color-cloudy)" opacity="0.7" />
          <ellipse cx="34" cy="34" rx="7" ry="5" fill="var(--color-cloudy)" opacity="0.6" />
        </svg>
      );

    case 'partly-cloudy':
      return (
        <svg {...props} aria-label="Parzialmente nuvoloso">
          <circle cx="18" cy="18" r="7" fill="#FBBF24" />
          {[0, 60, 120, 180, 240, 300].map(angle => (
            <line
              key={angle}
              x1="18" y1="18"
              x2={18 + 11 * Math.cos((angle * Math.PI) / 180)}
              y2={18 + 11 * Math.sin((angle * Math.PI) / 180)}
              stroke="#FBBF24"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
          <ellipse cx="29" cy="30" rx="12" ry="7.5" fill="#94A3B8" />
          <ellipse cx="22" cy="32" rx="10" ry="6.5" fill="#94A3B8" />
          <ellipse cx="35" cy="32" rx="8" ry="5.5" fill="#94A3B8" />
        </svg>
      );

    case 'cloudy':
      return (
        <svg {...props} aria-label="Nuvoloso">
          <ellipse cx="26" cy="22" rx="13" ry="9" fill="#94A3B8" />
          <ellipse cx="18" cy="25" rx="11" ry="7.5" fill="#94A3B8" />
          <ellipse cx="31" cy="26" rx="10" ry="6.5" fill="#94A3B8" />
          <ellipse cx="22" cy="28" rx="13" ry="7" fill="#CBD5E1" />
        </svg>
      );

    case 'foggy':
      return (
        <svg {...props} aria-label="Nebbia">
          <ellipse cx="24" cy="16" rx="14" ry="8" fill="#9CA3AF" opacity="0.7" />
          {[22, 28, 34].map(y => (
            <line key={y} x1="8" y1={y} x2="40" y2={y} stroke="#9CA3AF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          ))}
        </svg>
      );

    case 'drizzle':
      return (
        <svg {...props} aria-label="Pioggerellina">
          <ellipse cx="26" cy="18" rx="13" ry="8" fill="#64748B" />
          <ellipse cx="18" cy="21" rx="10" ry="6.5" fill="#64748B" />
          <ellipse cx="32" cy="22" rx="9" ry="5.5" fill="#64748B" />
          {[18, 24, 30].map((x, i) => (
            <line key={x} x1={x} y1={30 + i * 1} x2={x - 2} y2={38 + i * 1} stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
          ))}
        </svg>
      );

    case 'rainy':
    case 'showers':
      return (
        <svg {...props} aria-label="Pioggia">
          <ellipse cx="26" cy="17" rx="13" ry="8" fill="#475569" />
          <ellipse cx="18" cy="20" rx="10" ry="6.5" fill="#475569" />
          <ellipse cx="32" cy="21" rx="9" ry="5.5" fill="#475569" />
          {[16, 22, 28, 34].map((x, i) => (
            <line key={x} x1={x} y1={30} x2={x - 3} y2={40 + i % 2} stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </svg>
      );

    case 'snowy':
    case 'snow-showers':
      return (
        <svg {...props} aria-label="Neve">
          <ellipse cx="26" cy="17" rx="13" ry="8" fill="#93C5FD" />
          <ellipse cx="18" cy="20" rx="10" ry="6.5" fill="#93C5FD" />
          <ellipse cx="32" cy="21" rx="9" ry="5.5" fill="#93C5FD" />
          {[18, 26, 34].map(x => (
            <text key={x} x={x - 4} y="42" fontSize="10" fill="#BFDBFE">❄</text>
          ))}
        </svg>
      );

    case 'thunderstorm':
      return (
        <svg {...props} aria-label="Temporale">
          <ellipse cx="26" cy="14" rx="13" ry="8" fill="#374151" />
          <ellipse cx="18" cy="17" rx="10" ry="6.5" fill="#374151" />
          <ellipse cx="32" cy="18" rx="9" ry="5.5" fill="#374151" />
          <polygon points="26,26 20,36 24,36 22,46 30,32 26,32" fill="#FCD34D" />
        </svg>
      );

    default:
      return (
        <svg {...props} aria-label="Meteo">
          <ellipse cx="24" cy="22" rx="14" ry="9" fill="#94A3B8" />
        </svg>
      );
  }
}
