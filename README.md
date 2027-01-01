# Netflickers

Unified media discovery workspace combining a Next.js App Router frontend (`apps/web/`), an Express API (`services/api/`), shared TypeScript types (`shared/`), and deterministic Python curation utilities (`tools/`).

## Structure

- `apps/web/` — Next.js unified frontend.
- `services/api/` — Express REST API (see `PLAN.md` for architecture notes and standalone MongoDB/Qdrant roadmap).
- `shared/` — Shared TypeScript types.
- `tools/` — Deterministic catalog filtering (`catalog.py`), rating filter (`rating_filter.py`), and watch-tonight runtime/mood picker (`watch_tonight.py`).
- `tests/` — Python `unittest` suite covering the curation utilities.

## Getting Started

```bash
npm run dev:api   # Express API
npm run dev:web   # Next.js frontend
npm run lint:web
npm run build:web
```

Run curation unit tests:

```bash
python3 -B -m unittest discover -s tests
```

Included helpers: `tools/catalog.py`, `tools/rating_filter.py`, `tools/watch_tonight.py`, and `tools/watchlist_export.py` (formula-safe CSV and JSON watchlist exports).
