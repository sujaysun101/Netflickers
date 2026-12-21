import math
from typing import Any, Dict, List, Set

# 12-dim latent genre/mood space matching pgvector `vector(12)`
LATENT_AXES = [
    "scifi",
    "fantasy",
    "thriller",
    "romance",
    "drama",
    "comedy",
    "action",
    "nature",
    "urban",
    "music",
    "mystery",
    "calm",
]


def build_embedding(tags: List[str], genre: str | None = None) -> List[float]:
    tokens = {t.lower() for t in tags}
    if genre:
        tokens.add(genre.lower().replace("-", ""))
    vec = [1.0 if axis in tokens else 0.0 for axis in LATENT_AXES]
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [round(v / norm, 4) for v in vec]


def cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


def rank_feed(
    items: List[Dict[str, Any]],
    preferences: Dict[str, Any] | None = None,
    telemetry_by_clip: Dict[str, Dict[str, Any]] | None = None,
    seen_ids: Set[str] | None = None,
) -> List[Dict[str, Any]]:
    prefs = preferences or {}
    telemetry = telemetry_by_clip or {}
    seen = seen_ids or set()

    liked_tags = {str(t).lower() for t in prefs.get("likedTags", [])}
    favorite_genres = {str(g).lower() for g in prefs.get("favoriteGenres", [])}
    engagement_scores = prefs.get("engagementScores", {})

    # Build user preference vector from liked tags, favorite genres, and high-completion clips
    user_vec = [0.0] * len(LATENT_AXES)
    for idx, axis in enumerate(LATENT_AXES):
        if axis in liked_tags or axis in favorite_genres:
            user_vec[idx] += 1.0

    for item in items:
        t = telemetry.get(item["id"])
        if t and (t.get("completion_pct", 0) >= 60 or t.get("rewatch_count", 0) > 0):
            weight = (t.get("completion_pct", 0) / 100.0) + t.get("rewatch_count", 0) * 0.5
            for idx, val in enumerate(item.get("embedding", [])):
                user_vec[idx] += val * weight

    ranked: List[Dict[str, Any]] = []
    for item in items:
        item_tags = [str(t).lower() for t in item.get("tags", [])]
        item_genre = str(item.get("genre") or "").lower()

        vec_sim = cosine_similarity(user_vec, item.get("embedding", []))
        tag_boost = sum(1.2 for t in item_tags if t in liked_tags)
        genre_match = bool(item_genre and item_genre in favorite_genres)
        genre_boost = 15.0 if genre_match else 0.0

        clip_tel = telemetry.get(item["id"], {})
        completion_pct = float(clip_tel.get("completion_pct", 0.0))
        rewatch_count = int(clip_tel.get("rewatch_count", 0))

        # Implicit watch-time signal boost
        telemetry_boost = (completion_pct * 0.15) + (rewatch_count * 12.0)
        personal_engagement = float(engagement_scores.get(item["id"], 0))
        seen_penalty = -4.0 if item["id"] in seen and rewatch_count == 0 else 0.0

        score = (
            float(item.get("engagement", 75)) * 0.55
            + float(item.get("recency", 0.8)) * 100 * 0.25
            + vec_sim * 25.0
            + tag_boost * 8.0
            + genre_boost
            + telemetry_boost
            + personal_engagement * 0.4
            + seen_penalty
        )

        matched_tag = next((t for t in item_tags if t in liked_tags), None)
        if rewatch_count > 0:
            reason = f"Rewatched {rewatch_count}x • High affinity"
        elif vec_sim > 0.35 and item.get("genre"):
            reason = f"Vector match • {item['genre']}"
        elif genre_match and item.get("genre"):
            reason = f"Because you love {item['genre']}"
        elif matched_tag:
            reason = f"Matches #{matched_tag}"
        elif completion_pct >= 75:
            reason = f"{int(completion_pct)}% watched"
        elif float(item.get("recency", 0)) >= 0.9:
            reason = "Fresh drop"
        else:
            reason = "Trending now"

        enriched = {
            **item,
            "score": round(score, 2),
            "recommendationReason": reason,
        }
        ranked.append(enriched)

    ranked.sort(key=lambda x: x["score"], reverse=True)
    return ranked
