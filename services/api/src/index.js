import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { rankFeed } from '../../../services/ai/ranker.js';
import { clips as initialClips } from './data/clips.js';
import { flicks as initialFlicks } from './data/flicks.js';
import { authGuard, optionalAuth, signToken } from './middleware/auth.js';

const app = express();

// In-memory store for MVP (can be swapped for MongoDB later)
const store = {
  items: [...initialClips, ...initialFlicks].map((item) => ({
    ...item,
    commentList: Array.isArray(item.commentList) ? [...item.commentList] : [],
  })),
};

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 60_000, max: 240 }));
app.use(optionalAuth);

app.get('/', (_req, res) => {
  res.json({
    service: 'netflickers-api',
    status: 'ok',
    frontend: 'http://localhost:3000',
    endpoints: ['/health', '/api/clips', '/api/flicks', '/api/feed', '/api/auth/login', '/api/auth/me'],
  });
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'netflickers-api', count: store.items.length });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, name } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  const displayName =
    String(name || '').trim() ||
    cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '');

  const user = {
    id: `user-${Buffer.from(cleanEmail).toString('hex').slice(0, 10)}`,
    email: cleanEmail,
    name: displayName,
    avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(displayName)}`,
  };

  const token = signToken(user);
  res.json({ token, user });
});

app.post('/api/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/auth/me', authGuard, (req, res) => {
  res.json({ user: req.user });
});

// Media routes
function filterItems(items, { kind, query, genre }) {
  return items.filter((item) => {
    if (kind && kind !== 'all' && item.kind !== kind) return false;
    if (genre && genre !== 'all') {
      const itemGenre = (item.genre || '').toLowerCase();
      if (itemGenre !== String(genre).toLowerCase()) return false;
    }
    if (query) {
      const q = String(query).toLowerCase();
      const hay = [
        item.title,
        item.description,
        item.source,
        item.genre || '',
        ...(item.tags || []),
        item.user?.name || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

app.get('/api/clips', (req, res) => {
  const filtered = filterItems(store.items, {
    kind: 'clip',
    query: req.query.q,
    genre: req.query.genre,
  });
  res.json(filtered);
});

app.get('/api/flicks', (req, res) => {
  const filtered = filterItems(store.items, {
    kind: 'flick',
    query: req.query.q,
    genre: req.query.genre,
  });
  res.json(filtered);
});

app.get('/api/feed', (req, res) => {
  const filtered = filterItems(store.items, {
    kind: req.query.kind || 'all',
    query: req.query.q,
    genre: req.query.genre,
  });
  const ranked = rankFeed(filtered, {});
  res.json({ items: ranked });
});

app.post('/api/feed', (req, res) => {
  const { items = [], preferences = {}, kind = 'all', query = '', genre = 'all' } = req.body || {};
  const sourceItems = items.length ? items : store.items;
  const filtered = filterItems(sourceItems, { kind, query, genre });
  const ranked = rankFeed(filtered, preferences);
  res.json({ items: ranked });
});

// Create new clip/flick (requires auth)
app.post('/api/items', authGuard, (req, res) => {
  const { title, description, videoUrl, thumbnailUrl, kind = 'flick', source = 'FlickR', tags = [], genre } =
    req.body || {};

  if (!title || !videoUrl) {
    return res.status(400).json({ error: 'title and videoUrl are required' });
  }

  const newItem = {
    id: `${kind === 'clip' ? 'c' : 'f'}-${Date.now()}`,
    kind: kind === 'clip' ? 'clip' : 'flick',
    title: String(title).trim(),
    description: String(description || '').trim(),
    videoUrl: String(videoUrl).trim(),
    thumbnailUrl:
      String(thumbnailUrl || '').trim() ||
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=720&h=1280&fit=crop',
    duration: 30,
    views: 1,
    likes: 0,
    comments: 0,
    shares: 0,
    source,
    uploadDate: new Date().toISOString(),
    tags: Array.isArray(tags) ? tags : [],
    engagement: 75,
    recency: 1.0,
    genre: genre || 'General',
    user: {
      id: req.user.id,
      name: req.user.name,
      avatar: req.user.avatar,
      followers: 1,
    },
    commentList: [],
  };

  store.items.unshift(newItem);
  res.status(201).json({ item: newItem });
});

// Engagement tracking
app.post('/api/items/:id/engage', (req, res) => {
  const { id } = req.params;
  const { action } = req.body || {};
  const item = store.items.find((it) => it.id === id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }

  switch (action) {
    case 'like':
      item.likes += 1;
      item.engagement = Math.min(100, item.engagement + 1);
      break;
    case 'unlike':
      item.likes = Math.max(0, item.likes - 1);
      break;
    case 'share':
      item.shares += 1;
      item.engagement = Math.min(100, item.engagement + 1);
      break;
    case 'watchFull':
      item.views += 1;
      item.engagement = Math.min(100, item.engagement + 2);
      break;
    default:
      break;
  }

  res.json({ item });
});

// Comments
app.post('/api/items/:id/comments', (req, res) => {
  const { id } = req.params;
  const { text, author } = req.body || {};
  const item = store.items.find((it) => it.id === id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: 'Comment text is required' });
  }
  const cleanText = String(text).trim();
  if (cleanText.length > 2000) {
    return res.status(400).json({ error: 'Comment must be 2000 characters or fewer' });
  }

  const comment = {
    id: `cm-${Date.now()}`,
    author: req.user?.name || String(author || 'Guest').trim().slice(0, 80),
    text: cleanText,
    createdAt: new Date().toISOString(),
  };

  item.commentList.unshift(comment);
  item.comments += 1;
  res.status(201).json({ comment, comments: item.comments });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Netflickers API on http://localhost:${port}`));
