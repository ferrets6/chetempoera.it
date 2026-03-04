import type { Theme } from '../../types';
import './ThemeToggle.css';

interface Props {
  theme: Theme;
  onToggle: () => void;
}

const labels: Record<Theme, string> = {
  auto: 'Auto',
  light: 'Giorno',
  dark: 'Notte',
};

const icons: Record<Theme, string> = {
  auto: '◐',
  light: '☀',
  dark: '☾',
};

export default function ThemeToggle({ theme, onToggle }: Props) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      title={`Tema: ${labels[theme]} — clicca per cambiare`}
      aria-label={`Tema attuale: ${labels[theme]}`}
    >
      <span className="theme-toggle__icon">{icons[theme]}</span>
      <span className="theme-toggle__label">{labels[theme]}</span>
    </button>
  );
}
