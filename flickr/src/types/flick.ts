export interface Flick {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  source: 'Netflix' | 'Hulu' | 'Disney+' | 'HBO' | 'ESPN' | 'NatGeo';
  sourceLogo: string;
  uploadDate: string;
  tags: string[];
  user: {
    id: string;
    name: string;
    avatar: string;
    followers: number;
  };
  isLiked?: boolean;
  isDisliked?: boolean;
  isSaved?: boolean;
}
