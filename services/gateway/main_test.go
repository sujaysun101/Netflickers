package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func signTestToken(t *testing.T, secret string, c Claims) string {
	t.Helper()
	h := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	b, _ := json.Marshal(c)
	p := base64.RawURLEncoding.EncodeToString(b)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(h + "." + p))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return h + "." + p + "." + sig
}

func TestGatewayFailClosedAndRBAC(t *testing.T) {
	mux := newMux()
	t.Setenv("AUTH_SECRET", "")

	req := httptest.NewRequest(http.MethodGet, "/ready", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 when AUTH_SECRET missing, got %d", rec.Code)
	}

	secret := "netflickers-test-secret-key-0123456789"
	t.Setenv("AUTH_SECRET", secret)

	viewerTok := signTestToken(t, secret, Claims{Sub: "u1", Role: "viewer", Exp: time.Now().Add(time.Minute).Unix()})
	req = httptest.NewRequest(http.MethodGet, "/api/admin/status", nil)
	req.Header.Set("Authorization", "Bearer "+viewerTok)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for viewer on admin route, got %d", rec.Code)
	}

	adminTok := signTestToken(t, secret, Claims{Sub: "a1", Role: "admin", Exp: time.Now().Add(time.Minute).Unix()})
	req = httptest.NewRequest(http.MethodGet, "/api/admin/status", nil)
	req.Header.Set("Authorization", "Bearer "+adminTok)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for admin route, got %d", rec.Code)
	}
}

func TestWatchTonightFiltersCorrectly(t *testing.T) {
	secret := "netflickers-test-secret-key-0123456789"
	t.Setenv("AUTH_SECRET", secret)
	tok := signTestToken(t, secret, Claims{Sub: "u1", Role: "viewer", Exp: time.Now().Add(time.Minute).Unix()})

	body, _ := json.Marshal(WatchTonightRequest{
		MaxRuntimeMin: 100,
		Mood:          "thriller",
		Candidates: []WatchCandidate{
			{ID: "1", Title: "Short Thriller", RuntimeMin: 90, Mood: "Thriller", Watched: false},
			{ID: "2", Title: "Long Thriller", RuntimeMin: 150, Mood: "thriller", Watched: false},
			{ID: "3", Title: "Already Seen", RuntimeMin: 80, Mood: "thriller", Watched: true},
			{ID: "4", Title: "Comedy", RuntimeMin: 85, Mood: "comedy", Watched: false},
		},
	})
	req := httptest.NewRequest(http.MethodPost, "/api/watch-tonight", bytes.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+tok)
	rec := httptest.NewRecorder()
	newMux().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var resp struct {
		Matches []WatchCandidate `json:"matches"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Matches) != 1 || resp.Matches[0].ID != "1" {
		t.Fatalf("unexpected matches: %+v", resp.Matches)
	}
}
