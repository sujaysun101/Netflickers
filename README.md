# Netflickers

Mobile-first Flutter web app for swiping through movie trailers, browsing the catalog, and keeping a watchlist. Trailers play from media URLs the API returns, or from an official YouTube embed when the API sends a YouTube id. **Watch on Netflix** opens that link in a new browser tab. This app does not download or redistribute Netflix video.

## Run

`PORT` is the port the web server should listen on.

```bash
flutter run -d web-server --web-hostname 0.0.0.0 --web-port $PORT
```

The API base URL defaults to `http://localhost:5080`. Override it, and the watchlist user id, when you need to:

```bash
flutter run -d web-server --web-hostname 0.0.0.0 --web-port $PORT \
  --dart-define=API_BASE_URL=http://localhost:5080 \
  --dart-define=USER_ID=demo
```

The browser calls the API from a different origin, so the API has to allow that origin (CORS). Requests send `X-User-Id` (default `demo`) for the watchlist.

```bash
flutter test
```

## API

JSON is camelCase. A list response may be a bare array or an object with `items` (also accepted: `movies`, `results`).

| Method | Path | Body / query |
| --- | --- | --- |
| GET | `/api/feed` | `limit`, optional `cursor`. Response may include `nextCursor`. |
| GET | `/api/movies` | `query`, `page`, `pageSize` |
| GET | `/api/movies/{id}` | Movie object |
| GET | `/api/watchlist` | Same list shape as the feed |
| POST | `/api/watchlist` | `{ "movieId": "<id>" }` |
| DELETE | `/api/watchlist/{movieId}` | |

A movie object:

```json
{
  "id": "550",
  "title": "Example",
  "overview": "Short synopsis.",
  "releaseYear": 1999,
  "posterUrl": "https://image.example/poster.jpg",
  "backdropUrl": "https://image.example/backdrop.jpg",
  "trailerUrl": "https://cdn.example/trailer.mp4",
  "youtubeKey": "abcdefghijk",
  "netflixUrl": "https://www.netflix.com/title/550",
  "genres": ["Drama"],
  "voteAverage": 8.4,
  "score": 0.82
}
```

`posterPath` and `backdropPath` values that start with `/` are loaded from TMDB's image CDN. A `trailerUrl` on `netflix.com` is not played; it is only used as the external watch link. YouTube links are embedded from `youtube-nocookie.com` and are not downloaded.
