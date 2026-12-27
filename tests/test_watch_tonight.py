import unittest

from tools.watch_tonight import pick_watch_tonight


class WatchTonightTests(unittest.TestCase):
    def setUp(self) -> None:
        self.watchlist = [
            {
                "title": "Long Epic",
                "runtime_minutes": 180,
                "genres": ["drama"],
                "services": ["mubi"],
                "rating": 9.1,
                "friend_rating": 9.0,
                "watched": False,
            },
            {
                "title": "Crisp Noir",
                "runtime_minutes": 88,
                "genres": ["thriller", "mystery"],
                "services": ["criterion", "mubi"],
                "rating": 8.0,
                "friend_rating": 9.2,
                "watched": False,
            },
            {
                "title": "Already Seen",
                "runtime_minutes": 85,
                "genres": ["thriller"],
                "services": ["mubi"],
                "rating": 8.8,
                "friend_rating": 9.5,
                "watched": True,
            },
            {
                "title": "Wrong Service",
                "runtime_minutes": 82,
                "genres": ["thriller"],
                "services": ["rent"],
                "rating": 8.4,
                "friend_rating": 8.0,
                "watched": False,
            },
        ]

    def test_filters_by_runtime_mood_service_and_unwatched(self) -> None:
        picks = pick_watch_tonight(
            self.watchlist,
            max_runtime_minutes=95,
            mood_genres=["thriller"],
            available_on=["mubi"],
        )
        self.assertEqual([p["title"] for p in picks], ["Crisp Noir"])
        self.assertIn("watch_score", picks[0])

    def test_include_watched_returns_watched_items(self) -> None:
        picks = pick_watch_tonight(
            self.watchlist,
            max_runtime_minutes=95,
            mood_genres=["thriller"],
            available_on=["mubi"],
            include_watched=True,
        )
        self.assertEqual([p["title"] for p in picks], ["Already Seen", "Crisp Noir"])

    def test_invalid_runtime_raises(self) -> None:
        with self.assertRaises(ValueError):
            pick_watch_tonight(self.watchlist, max_runtime_minutes=0)


if __name__ == "__main__":
    unittest.main()
