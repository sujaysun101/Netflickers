"""Context-aware 'Watch Tonight' watchlist picker for Netflickers.

Solves watchlist paralysis by filtering saved titles by available time,
mood/genre, streaming availability, and unwatched status, then ranking by
friend rating boost and base rating.
"""

from __future__ import annotations

from typing import Iterable, Mapping, Sequence


def pick_watch_tonight(
    watchlist: Iterable[Mapping[str, object]],
    *,
    max_runtime_minutes: int | None = None,
    mood_genres: Sequence[str] = (),
    available_on: Sequence[str] = (),
    include_watched: bool = False,
    limit: int = 5,
) -> list[dict[str, object]]:
    """Return top watchlist picks matching tonight's constraints."""
    if max_runtime_minutes is not None and max_runtime_minutes <= 0:
        raise ValueError("max_runtime_minutes must be positive")
    if limit <= 0:
        return []

    wanted_genres = {g.strip().lower() for g in mood_genres if g.strip()}
    wanted_services = {s.strip().lower() for s in available_on if s.strip()}

    scored: list[tuple[float, str, dict[str, object]]] = []
    for item in watchlist:
        if not include_watched and bool(item.get("watched", False)):
            continue

        runtime = item.get("runtime_minutes")
        if max_runtime_minutes is not None:
            if runtime is None or int(runtime) > max_runtime_minutes:
                continue

        item_genres = {str(g).strip().lower() for g in item.get("genres", ())}
        if wanted_genres and not (item_genres & wanted_genres):
            continue

        item_services = {str(s).strip().lower() for s in item.get("services", ())}
        if wanted_services and not (item_services & wanted_services):
            continue

        base_rating = float(item.get("rating", 0.0))
        friend_rating = float(item.get("friend_rating", 0.0))
        genre_bonus = 0.5 * len(item_genres & wanted_genres) if wanted_genres else 0.0
        score = base_rating + (1.25 * friend_rating if friend_rating > 0 else 0.0) + genre_bonus

        enriched = dict(item)
        enriched["watch_score"] = round(score, 3)
        scored.append((score, str(item.get("title", "")).lower(), enriched))

    scored.sort(key=lambda pair: (-pair[0], pair[1]))
    return [pair[2] for pair in scored[:limit]]
