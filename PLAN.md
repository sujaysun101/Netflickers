# Netflickers Unified — Plan

## Goal
Combine `netflix-web` (Netflix clips feed) and `flickr` (FlickR vertical feed) into one app with a shared backend, middleware, and AI layer.

## Stack (Ruby unavailable on this machine → Node)
- Frontend: Next.js 16 (App Router) + React 19 + Tailwind 4 (merged from both apps)
- Backend: Express (Node) REST API + MongoDB (reused from flickr adapter)
- Middleware: CORS, auth (NextAuth JWT), rate limiting, request logging
- AI: recommendation/ranking endpoint (heuristic + optional OpenAI) for feed personalization

## Structure
```
Netflickers/
  apps/web/          # unified Next.js frontend
  services/api/      # Express backend
  services/ai/       # AI ranking module (imported by api)
  shared/types/      # shared TS types
```

## Phases
1. Scaffold unified Next.js app, migrate components from both apps.
2. Scaffold Express backend with routes: /clips, /flicks, /feed (personalized), /auth.
3. Add middleware: cors, helmet, morgan, rate-limit, auth guard.
4. Add AI module: score clips by engagement/recency/tags, return ranked feed.
5. Wire frontend to backend via env-configured API base.
6. Typecheck + lint + dev smoke test.

## Notes
- Ruby requested but not installed; using Node/TS. Can swap backend to Ruby (Rails/Sinatra) later.
- No DB required for MVP (mock data + in-memory); Mongo optional.
