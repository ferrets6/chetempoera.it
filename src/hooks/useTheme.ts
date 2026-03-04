import { useState, useEffect } from 'react';
import type { Theme } from '../types';
import { getTheme, saveTheme } from '../utils/cookies';

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
    saveTheme(theme);
  }, [theme]);

  function cycleTheme() {
    setThemeState(prev => {
      if (prev === 'auto') return 'light';
      if (prev === 'light') return 'dark';
      return 'auto';
    });
  }

  return { theme, cycleTheme };
}
