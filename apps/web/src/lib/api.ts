import type { AuthUser, FeedComment, FeedItem, MediaKind, UserPreferences } from '@/types/flick';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001').replace(/\/$/, '');

function authHeaders(token?: string | null): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchPersonalizedFeed(params: {
  preferences: UserPreferences;
  kind?: 'all' | MediaKind;
  query?: string;
  genre?: string;
}): Promise<{ items: FeedItem[]; fromApi: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preferences: params.preferences,
        kind: params.kind || 'all',
        query: params.query || '',
        genre: params.genre || 'all',
      }),
    });
    if (!res.ok) throw new Error(`Feed request failed: ${res.status}`);
    const data = await res.json();
    return { items: data.items || [], fromApi: true };
  } catch (err) {
    console.warn('API unreachable, using local fallback:', err);
    return { items: [], fromApi: false };
  }
}

export async function engageItem(
  id: string,
  action: 'like' | 'unlike' | 'share' | 'watchFull',
  token?: string | null
): Promise<FeedItem | null> {
  try {
    const res = await fetch(`${API_BASE}/api/items/${encodeURIComponent(id)}/engage`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ action }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.item || null;
  } catch {
    return null;
  }
}

export async function postComment(
  id: string,
  text: string,
  author?: string,
  token?: string | null
): Promise<{ comment: FeedComment; comments: number } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/items/${encodeURIComponent(id)}/comments`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ text, author }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function loginWithEmail(
  email: string,
  name?: string
): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Login failed');
  }
  return data;
}

export async function fetchCurrentUser(token: string): Promise<AuthUser | null> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: authHeaders(token),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user || null;
  } catch {
    return null;
  }
}

export async function recordWatchTelemetry(
  payload: {
    userId?: string;
    clipId: string;
    completionPct: number;
    rewatchCount: number;
    watchMs: number;
  },
  token?: string | null
): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/telemetry/watch`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        userId: payload.userId || 'guest',
        clipId: payload.clipId,
        completionPct: Math.min(100, Math.max(0, payload.completionPct)),
        rewatchCount: Math.max(0, payload.rewatchCount),
        watchMs: Math.max(0, payload.watchMs),
      }),
    });
  } catch {
    // Telemetry is best-effort
  }
}

export async function createFeedItem(
  payload: {
    title: string;
    description: string;
    videoUrl: string;
    kind: MediaKind;
    genre?: string;
    tags: string[];
  },
  token: string
): Promise<FeedItem> {
  const res = await fetch(`${API_BASE}/api/items`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to publish');
  }
  return data.item;
}
