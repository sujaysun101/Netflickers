import { useState, useEffect, useCallback } from 'react';
import type { NetflixClip, UserPreferences, EngagementData, ClipAction } from '../types';

const STORAGE_KEY = 'netflix_shortstream_preferences';

export const usePersonalization = () => {
  const [preferences, setPreferences] = useState<UserPreferences>({
    favoriteGenres: [],
    likedClips: [],
    savedClips: [],
    watchHistory: [],
    engagementScores: {}
  });

  // Load preferences from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setPreferences(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading preferences:', error);
      }
    }
  }, []);

  // Save preferences to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const recordEngagement = useCallback(async (clipId: string, action: ClipAction, watchTime?: number) => {
    // Record engagement data for analytics
    const engagementData: EngagementData = {
      clipId,
      action,
      timestamp: Date.now(),
      watchTime
    };
    
    // Here you would typically send the data to your analytics service
    console.log('Engagement recorded:', engagementData);

    setPreferences(prev => {
      const newPrefs = { ...prev };
      
      // Update engagement scores
      const currentScore = newPrefs.engagementScores[clipId] || 0;
      let scoreChange = 0;
      
      switch (action) {
        case 'like':
          scoreChange = 10;
          if (!newPrefs.likedClips.includes(clipId)) {
            newPrefs.likedClips.push(clipId);
          }
          break;
        case 'save':
          scoreChange = 15;
          if (!newPrefs.savedClips.includes(clipId)) {
            newPrefs.savedClips.push(clipId);
          }
          break;
        case 'watchFull':
          scoreChange = 20;
          break;
        case 'share':
          scoreChange = 5;
          break;
        case 'skip':
          scoreChange = -2;
          break;
      }

      // Add watch time bonus
      if (watchTime && watchTime > 30) {
        scoreChange += Math.floor(watchTime / 10);
      }

      newPrefs.engagementScores[clipId] = Math.max(0, currentScore + scoreChange);
      
      // Add to watch history
      if (!newPrefs.watchHistory.includes(clipId)) {
        newPrefs.watchHistory.push(clipId);
      }

      return newPrefs;
    });
  }, []);

  const updateFavoriteGenres = useCallback((clips: NetflixClip[]) => {
    const genreCount: Record<string, number> = {};
    
    clips.forEach(clip => {
      if (preferences.likedClips.includes(clip.id) || preferences.savedClips.includes(clip.id)) {
        genreCount[clip.genre] = (genreCount[clip.genre] || 0) + 1;
      }
    });

    const topGenres = Object.entries(genreCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([genre]) => genre);

    if (topGenres.length > 0) {
      setPreferences(prev => ({
        ...prev,
        favoriteGenres: [...new Set([...prev.favoriteGenres, ...topGenres])]
      }));
    }
  }, [preferences.likedClips, preferences.savedClips]);

  const getPersonalizedClips = useCallback((clips: NetflixClip[]): NetflixClip[] => {
    return clips.sort((a, b) => {
      const scoreA = preferences.engagementScores[a.id] || 0;
      const scoreB = preferences.engagementScores[b.id] || 0;
      
      // Boost score for favorite genres
      const genreBoostA = preferences.favoriteGenres.includes(a.genre) ? 5 : 0;
      const genreBoostB = preferences.favoriteGenres.includes(b.genre) ? 5 : 0;
      
      return (scoreB + genreBoostB) - (scoreA + genreBoostA);
    });
  }, [preferences.engagementScores, preferences.favoriteGenres]);

  const getRecommendationReason = useCallback((clip: NetflixClip): string => {
    if (preferences.favoriteGenres.includes(clip.genre)) {
      return `Because you love ${clip.genre} content`;
    }
    
    // Check if user has liked clips from the same genre
    // Note: In a real app, you'd store genre info with the liked clips
    if (preferences.likedClips.length > 0) {
      return `Based on your viewing history`;
    }
    
    return 'Trending now';
  }, [preferences.favoriteGenres, preferences.likedClips]);

  return {
    preferences,
    recordEngagement,
    updateFavoriteGenres,
    getPersonalizedClips,
    getRecommendationReason
  };
};
