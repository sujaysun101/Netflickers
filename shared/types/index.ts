export type MediaKind = 'clip' | 'flick';

export type MediaSource = 'Netflix' | 'Hulu' | 'Disney+' | 'HBO' | 'ESPN' | 'NatGeo' | 'FlickR';

export interface FeedUser {
  id: string;
  name: string;
  avatar: string;
  followers: number;
}

export interface FeedComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface FeedItem {
  id: string;
  kind: MediaKind;
  title: string;
  description: string;
  videoUrl: string;
  hlsUrl?: string;
  thumbnailUrl: string;
  duration: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  source: MediaSource;
  uploadDate: string;
  tags: string[];
  engagement: number;
  recency: number;
  user: FeedUser;
  // Netflix-style clip metadata
  genre?: string;
  year?: number;
  rating?: string;
  cast?: string[];
  externalUrl?: string;
  // Personalization & ranking fields
  score?: number;
  recommendationReason?: string;
  isLiked?: boolean;
  isSaved?: boolean;
  commentList?: FeedComment[];
}

export interface UserPreferences {
  likedTags: string[];
  favoriteGenres: string[];
  likedIds: string[];
  savedIds: string[];
  watchHistory: string[];
  engagementScores: Record<string, number>;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar: string;
}
