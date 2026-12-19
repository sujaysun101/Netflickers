import { Flick } from '@/types/flick';

export const mockFlicks: Flick[] = [
  {
    id: '1',
    title: 'Epic Battle Scene - The Last Kingdom',
    description: 'Intense battle sequence from the final season of The Last Kingdom on Netflix.',
    videoUrl: 'https://example.com/video1.mp4',
    thumbnailUrl: 'https://via.placeholder.com/720x1280/1a1a2e/ffffff?text=The+Last+Kingdom',
    duration: 45,
    views: 1245678,
    likes: 98765,
    comments: 5432,
    shares: 3210,
    source: 'Netflix',
    sourceLogo: '/netflix-logo.png',
    uploadDate: '2025-10-28T15:30:00Z',
    tags: ['action', 'battle', 'historical', 'drama'],
    user: {
      id: 'user1',
      name: 'MovieBuff42',
      avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
      followers: 12345
    }
  },
  {
    id: '2',
    title: 'Baby Yoda Cuteness Overload',
    description: 'The most adorable moments from The Mandalorian Season 3',
    videoUrl: 'https://example.com/video2.mp4',
    thumbnailUrl: 'https://via.placeholder.com/720x1280/16213e/ffffff?text=Baby+Yoda',
    duration: 38,
    views: 2345678,
    likes: 198765,
    comments: 8765,
    shares: 5432,
    source: 'Disney+',
    sourceLogo: '/disney-logo.png',
    uploadDate: '2025-10-27T10:15:00Z',
    tags: ['sci-fi', 'cute', 'star wars', 'family'],
    user: {
      id: 'user2',
      name: 'StarWarsFanatic',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      followers: 87654
    }
  },
  {
    id: '3',
    title: 'House of the Dragon - Best Moments',
    description: 'The most epic scenes from House of the Dragon Season 1',
    videoUrl: 'https://example.com/video3.mp4',
    thumbnailUrl: 'https://via.placeholder.com/720x1280/0f3460/ffffff?text=House+of+the+Dragon',
    duration: 52,
    views: 3456789,
    likes: 287654,
    comments: 12345,
    shares: 7654,
    source: 'HBO',
    sourceLogo: '/hbo-logo.png',
    uploadDate: '2025-10-26T18:45:00Z',
    tags: ['fantasy', 'drama', 'dragons', 'action'],
    user: {
      id: 'user3',
      name: 'ThronesLover',
      avatar: 'https://randomuser.me/api/portraits/men/67.jpg',
      followers: 234567
    }
  }
];
