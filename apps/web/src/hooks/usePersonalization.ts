'use client';

import { useState, useEffect, useCallback } from 'react';
import type { FeedItem, UserPreferences } from '@/types/flick';

const STORAGE_KEY = 'netflickers_preferences_v1';

const DEFAULT_PREFS: UserPreferences = {
  likedTags: [],
  favoriteGenres: [],
  likedIds: [],
  savedIds: [],
  watchHistory: [],
  engagementScores: {},
};

export function usePersonalization() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFS;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
      }
    } catch (err) {
      console.error('Failed to load preferences:', err);
    }
    return DEFAULT_PREFS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch (err) {
      console.error('Failed to save preferences:', err);
    }
  }, [preferences]);

  const toggleLike = useCallback((item: FeedItem): boolean => {
    let nowLiked = false;
    setPreferences((prev) => {
      const exists = prev.likedIds.includes(item.id);
      nowLiked = !exists;
      const likedIds = exists
        ? prev.likedIds.filter((id) => id !== item.id)
        : [...prev.likedIds, item.id];

      const likedTags = exists
        ? prev.likedTags
        : Array.from(new Set([...prev.likedTags, ...(item.tags || [])]));

      const favoriteGenres =
        !exists && item.genre
          ? Array.from(new Set([...prev.favoriteGenres, item.genre]))
          : prev.favoriteGenres;

      const currentScore = prev.engagementScores[item.id] || 0;
      const nextScore = Math.max(0, currentScore + (exists ? -10 : 10));

      return {
        ...prev,
        likedIds,
        likedTags,
        favoriteGenres,
        engagementScores: { ...prev.engagementScores, [item.id]: nextScore },
      };
    });
    return nowLiked;
  }, []);

  const toggleSave = useCallback((item: FeedItem): boolean => {
    let nowSaved = false;
    setPreferences((prev) => {
      const exists = prev.savedIds.includes(item.id);
      nowSaved = !exists;
      const savedIds = exists
        ? prev.savedIds.filter((id) => id !== item.id)
        : [...prev.savedIds, item.id];

      const favoriteGenres =
        !exists && item.genre
          ? Array.from(new Set([...prev.favoriteGenres, item.genre]))
          : prev.favoriteGenres;

      const currentScore = prev.engagementScores[item.id] || 0;
      const nextScore = Math.max(0, currentScore + (exists ? -15 : 15));

      return {
        ...prev,
        savedIds,
        favoriteGenres,
        engagementScores: { ...prev.engagementScores, [item.id]: nextScore },
      };
    });
    return nowSaved;
  }, []);

  const recordView = useCallback((itemId: string) => {
    setPreferences((prev) => {
      if (prev.watchHistory.includes(itemId)) return prev;
      return {
        ...prev,
        watchHistory: [...prev.watchHistory, itemId],
        engagementScores: {
          ...prev.engagementScores,
          [itemId]: (prev.engagementScores[itemId] || 0) + 2,
        },
      };
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFS);
  }, []);

  return {
    preferences,
    hydrated: true,
    toggleLike,
    toggleSave,
    recordView,
    resetPreferences,
  };
}
