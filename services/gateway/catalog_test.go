package main

import "testing"

func TestRankWatchlistOrdersByRatingThenRuntime(t *testing.T) {
	items := []CatalogTitle{
		{ID: "a", Title: "Longer", Genre: "sci-fi", RuntimeMin: 120, FriendRating: 4.5, Available: true},
		{ID: "b", Title: "Shorter", Genre: "sci-fi", RuntimeMin: 95, FriendRating: 4.5, Available: true},
		{ID: "c", Title: "Top", Genre: "sci-fi", RuntimeMin: 110, FriendRating: 4.9, Available: true},
		{ID: "d", Title: "Unavailable", Genre: "sci-fi", RuntimeMin: 80, FriendRating: 5.0, Available: false},
	}
	got, err := rankWatchlist(items, "Sci-Fi", 125)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 3 || got[0].ID != "c" || got[1].ID != "b" || got[2].ID != "a" {
		t.Fatalf("unexpected ranking order: %+v", got)
	}
	if _, err := rankWatchlist(items, "", -1); err == nil {
		t.Fatal("expected error for negative max_runtime")
	}
}
