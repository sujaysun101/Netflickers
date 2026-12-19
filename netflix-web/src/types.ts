export interface NetflixClip {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number; // in seconds
  genre: string;
  year: number;
  rating: string;
  cast: string[];
  netflixUrl: string; // Deep link to Netflix
  tags: string[];
}

export type ClipAction = 'like' | 'save' | 'share' | 'watchFull' | 'skip';

export interface UserPreferences {
  favoriteGenres: string[];
  likedClips: string[];
  savedClips: string[];
  watchHistory: string[];
  engagementScores: Record<string, number>;
}

export interface EngagementData {
  clipId: string;
  action: ClipAction;
  timestamp: number;
  watchTime?: number;
}
