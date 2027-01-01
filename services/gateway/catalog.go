package main

import (
	"fmt"
	"sort"
	"strings"
)

type CatalogTitle struct {
	ID           string  `json:"id"`
	Title        string  `json:"title"`
	Genre        string  `json:"genre"`
	RuntimeMin   int     `json:"runtime_min"`
	FriendRating float64 `json:"friend_rating"`
	Available    bool    `json:"available"`
}

func rankWatchlist(items []CatalogTitle, genre string, maxRuntime int) ([]CatalogTitle, error) {
	if maxRuntime < 0 {
		return nil, fmt.Errorf("max_runtime must be non-negative")
	}
	g := strings.ToLower(strings.TrimSpace(genre))
	filtered := make([]CatalogTitle, 0, len(items))
	for _, it := range items {
		if !it.Available || it.RuntimeMin <= 0 {
			continue
		}
		if maxRuntime > 0 && it.RuntimeMin > maxRuntime {
			continue
		}
		if g != "" && strings.ToLower(strings.TrimSpace(it.Genre)) != g {
			continue
		}
		filtered = append(filtered, it)
	}
	sort.Slice(filtered, func(i, j int) bool {
		if filtered[i].FriendRating != filtered[j].FriendRating {
			return filtered[i].FriendRating > filtered[j].FriendRating
		}
		return filtered[i].RuntimeMin < filtered[j].RuntimeMin
	})
	return filtered, nil
}
