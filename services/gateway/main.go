package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

type WatchCandidate struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	RuntimeMin int    `json:"runtime_min"`
	Mood       string `json:"mood"`
	Watched    bool   `json:"watched"`
}

type WatchTonightRequest struct {
	MaxRuntimeMin int              `json:"max_runtime_min"`
	Mood          string           `json:"mood"`
	Candidates    []WatchCandidate `json:"candidates"`
}

func filterWatchTonight(req WatchTonightRequest) []WatchCandidate {
	mood := strings.ToLower(strings.TrimSpace(req.Mood))
	out := make([]WatchCandidate, 0, len(req.Candidates))
	for _, c := range req.Candidates {
		if c.Watched || c.RuntimeMin <= 0 {
			continue
		}
		if req.MaxRuntimeMin > 0 && c.RuntimeMin > req.MaxRuntimeMin {
			continue
		}
		if mood != "" && strings.ToLower(strings.TrimSpace(c.Mood)) != mood {
			continue
		}
		out = append(out, c)
	}
	return out
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("X-Frame-Options", "DENY")
	w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func allowedOrigin(origin string) bool {
	raw := os.Getenv("ALLOWED_ORIGINS")
	if strings.TrimSpace(raw) == "" {
		raw = "http://localhost:3000,http://127.0.0.1:3000"
	}
	for _, o := range strings.Split(raw, ",") {
		t := strings.TrimSpace(o)
		if t != "" && t != "*" && t == origin {
			return true
		}
	}
	return false
}

func requireRole(required string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "missing bearer token"})
			return
		}
		claims, status, msg := verifyHS256JWT(strings.TrimSpace(strings.TrimPrefix(auth, "Bearer ")), time.Now())
		if status != http.StatusOK {
			writeJSON(w, status, map[string]string{"error": msg})
			return
		}
		if !hasMinRole(claims.Role, required) {
			writeJSON(w, http.StatusForbidden, map[string]string{"error": "insufficient role"})
			return
		}
		next(w, r)
	}
}

func newMux() *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "netflickers-gateway"})
	})
	mux.HandleFunc("GET /ready", func(w http.ResponseWriter, r *http.Request) {
		if _, err := jwtSecret(); err != nil {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "not_ready", "reason": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ready"})
	})
	mux.HandleFunc("POST /api/watch-tonight", requireRole("viewer", func(w http.ResponseWriter, r *http.Request) {
		r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
		var req WatchTonightRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
			return
		}
		if len(req.Candidates) > 500 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "too many candidates"})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"matches": filterWatchTonight(req)})
	}))
	mux.HandleFunc("GET /api/admin/status", requireRole("admin", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "admin_ok"})
	}))
	return mux
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); origin != "" && allowedOrigin(origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8090"
	}
	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           withCORS(newMux()),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("netflickers-gateway listening on :%s", port)
	log.Fatal(srv.ListenAndServe())
}
