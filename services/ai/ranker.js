export function rankFeed(items, preferences = {}) {
  const likedTags = new Set((preferences.likedTags || []).map((t) => String(t).toLowerCase()));
  const favoriteGenres = new Set(
    (preferences.favoriteGenres || []).map((g) => String(g).toLowerCase())
  );
  const engagementScores = preferences.engagementScores || {};

  const scored = items.map((item) => {
    const itemTags = (item.tags || []).map((t) => String(t).toLowerCase());
    const matchedTag = itemTags.find((t) => likedTags.has(t));
    const tagBoost = itemTags.reduce((acc, t) => acc + (likedTags.has(t) ? 1.2 : 0), 0);

    const itemGenre = item.genre ? String(item.genre).toLowerCase() : '';
    const genreMatch = itemGenre && favoriteGenres.has(itemGenre);
    const genreBoost = genreMatch ? 15 : 0;

    const personalEngagement = Number(engagementScores[item.id] || 0);

    const score =
      (item.engagement || 0) * 0.6 +
      (item.recency || 0) * 100 * 0.3 +
      tagBoost * 10 +
      genreBoost +
      personalEngagement * 0.5;

    let recommendationReason = 'Trending now';
    if (genreMatch && item.genre) {
      recommendationReason = `Because you love ${item.genre}`;
    } else if (matchedTag) {
      recommendationReason = `Matches #${matchedTag}`;
    } else if (personalEngagement > 0) {
      recommendationReason = 'Based on your viewing history';
    } else if ((item.recency || 0) >= 0.9) {
      recommendationReason = 'Fresh drop';
    }

    return {
      ...item,
      score: Math.round(score * 100) / 100,
      recommendationReason,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
