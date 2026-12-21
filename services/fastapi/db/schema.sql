-- PostgreSQL + pgvector schema for Netflickers
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS clips (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('clip', 'flick')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  hls_url TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  duration_sec INTEGER NOT NULL DEFAULT 30,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  shares INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL,
  genre TEXT,
  release_year INTEGER,
  rating TEXT,
  cast_members TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  external_url TEXT,
  engagement_score REAL NOT NULL DEFAULT 75.0,
  recency_score REAL NOT NULL DEFAULT 0.8,
  embedding vector(12),
  creator_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  creator_avatar TEXT NOT NULL,
  creator_followers INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clips_embedding
  ON clips USING ivfflat (embedding vector_cosine_ops) WITH (lists = 10);

CREATE TABLE IF NOT EXISTS watch_telemetry (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  clip_id TEXT NOT NULL REFERENCES clips(id) ON DELETE CASCADE,
  completion_pct REAL NOT NULL DEFAULT 0.0,
  rewatch_count INTEGER NOT NULL DEFAULT 0,
  watch_ms INTEGER NOT NULL DEFAULT 0,
  liked BOOLEAN NOT NULL DEFAULT FALSE,
  saved BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, clip_id)
);

CREATE TABLE IF NOT EXISTS clip_comments (
  id TEXT PRIMARY KEY,
  clip_id TEXT NOT NULL REFERENCES clips(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
