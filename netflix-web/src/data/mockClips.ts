import type { NetflixClip } from '../types';

export const mockNetflixClips: NetflixClip[] = [
  {
    id: '1',
    title: 'Stranger Things - Eleven\'s Powers',
    description: 'Eleven demonstrates her telekinetic abilities in this intense moment from Stranger Things.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 30,
    genre: 'Sci-Fi',
    year: 2022,
    rating: 'TV-14',
    cast: ['Millie Bobby Brown', 'Finn Wolfhard', 'David Harbour'],
    netflixUrl: 'https://www.netflix.com/title/80057281',
    tags: ['supernatural', 'friendship', 'mystery']
  },
  {
    id: '2',
    title: 'The Witcher - Epic Sword Fight',
    description: 'Geralt of Rivia showcases his legendary combat skills in this breathtaking action sequence.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 25,
    genre: 'Fantasy',
    year: 2021,
    rating: 'TV-MA',
    cast: ['Henry Cavill', 'Anya Chalotra', 'Freya Allan'],
    netflixUrl: 'https://www.netflix.com/title/80189685',
    tags: ['action', 'magic', 'adventure']
  },
  {
    id: '3',
    title: 'Bridgerton - Romantic Ball Scene',
    description: 'Daphne and the Duke share a passionate moment at the ball in this romantic scene.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 35,
    genre: 'Romance',
    year: 2020,
    rating: 'TV-MA',
    cast: ['Phoebe Dynevor', 'Regé-Jean Page', 'Nicola Coughlan'],
    netflixUrl: 'https://www.netflix.com/title/80232398',
    tags: ['romance', 'period', 'drama']
  },
  {
    id: '4',
    title: 'Dark - Time Travel Mystery',
    description: 'A mind-bending moment from Dark that will leave you questioning everything.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 40,
    genre: 'Thriller',
    year: 2020,
    rating: 'TV-MA',
    cast: ['Louis Hofmann', 'Lisa Vicari', 'Maja Schöne'],
    netflixUrl: 'https://www.netflix.com/title/80100172',
    tags: ['mystery', 'time-travel', 'suspense']
  },
  {
    id: '5',
    title: 'Space Force - Comedy Gold',
    description: 'General Naird and his team navigate the absurdities of space bureaucracy.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 20,
    genre: 'Comedy',
    year: 2020,
    rating: 'TV-14',
    cast: ['Steve Carell', 'John Malkovich', 'Ben Schwartz'],
    netflixUrl: 'https://www.netflix.com/title/81021929',
    tags: ['comedy', 'space', 'bureaucracy']
  },
  {
    id: '6',
    title: 'Orange Is the New Black - Emotional Moment',
    description: 'A powerful scene that showcases the depth and complexity of the characters.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 30,
    genre: 'Drama',
    year: 2019,
    rating: 'TV-MA',
    cast: ['Taylor Schilling', 'Uzo Aduba', 'Danielle Brooks'],
    netflixUrl: 'https://www.netflix.com/title/70242311',
    tags: ['drama', 'prison', 'friendship']
  },
  {
    id: '7',
    title: 'Money Heist - The Professor\'s Plan',
    description: 'The Professor reveals another layer of his masterful heist strategy.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 25,
    genre: 'Crime',
    year: 2021,
    rating: 'TV-MA',
    cast: ['Álvaro Morte', 'Úrsula Corberó', 'Itziar Ituño'],
    netflixUrl: 'https://www.netflix.com/title/80192098',
    tags: ['heist', 'suspense', 'strategy']
  },
  {
    id: '8',
    title: 'Our Planet - Stunning Nature',
    description: 'Breathtaking footage of wildlife in their natural habitat from Our Planet.',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    duration: 35,
    genre: 'Documentary',
    year: 2019,
    rating: 'TV-PG',
    cast: ['David Attenborough'],
    netflixUrl: 'https://www.netflix.com/title/80049832',
    tags: ['nature', 'documentary', 'conservation']
  }
];

export const shuffleClips = (clips: NetflixClip[]): NetflixClip[] => {
  const shuffled = [...clips];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
