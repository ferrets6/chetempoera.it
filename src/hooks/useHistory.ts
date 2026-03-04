import { useState } from 'react';
import type { SavedLocation } from '../types';
import { getHistory, setHistory } from '../utils/cookies';

const MAX_HISTORY = 10;

export function useHistory() {
  const [history, setHistoryState] = useState<SavedLocation[]>(getHistory);

  function pushHistory(location: SavedLocation) {
    setHistoryState(prev => {
      const filtered = prev.filter(l => l.id !== location.id);
      const updated = [location, ...filtered].slice(0, MAX_HISTORY);
      setHistory(updated);
      return updated;
    });
  }

  function removeFromHistory(id: string) {
    setHistoryState(prev => {
      const updated = prev.filter(l => l.id !== id);
      setHistory(updated);
      return updated;
    });
  }

  return { history, pushHistory, removeFromHistory };
}
