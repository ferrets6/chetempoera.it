import { useState } from 'react';
import type { SavedLocation } from '../types';
import {
  getFavorites,
  setFavorites,
  getDefaultLocation,
  setDefaultLocation,
} from '../utils/cookies';

export function useFavorites() {
  const [favorites, setFavoritesState] = useState<SavedLocation[]>(getFavorites);
  const [defaultLocation, setDefaultState] = useState<SavedLocation | null>(getDefaultLocation);

  function addFavorite(location: SavedLocation) {
    setFavoritesState(prev => {
      if (prev.some(f => f.id === location.id)) return prev;
      const updated = [...prev, location];
      setFavorites(updated);
      return updated;
    });
  }

  function removeFavorite(id: string) {
    setFavoritesState(prev => {
      const updated = prev.filter(f => f.id !== id);
      setFavorites(updated);
      return updated;
    });
  }

  function isFavorite(id: string) {
    return favorites.some(f => f.id === id);
  }

  function updateDefault(location: SavedLocation | null) {
    setDefaultState(location);
    setDefaultLocation(location);
  }

  return { favorites, defaultLocation, addFavorite, removeFavorite, isFavorite, updateDefault };
}
