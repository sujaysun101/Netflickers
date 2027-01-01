package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"strings"
	"time"
)

var roleOrder = map[string]int{
	"viewer": 1,
	"member": 2,
	"admin":  3,
}

type Claims struct {
	Sub  string `json:"sub"`
	Role string `json:"role"`
	Exp  int64  `json:"exp"`
}

func jwtSecret() ([]byte, error) {
	s := strings.TrimSpace(os.Getenv("AUTH_SECRET"))
	if len(s) < 32 {
		return nil, errors.New("AUTH_SECRET must be set to at least 32 characters")
	}
	return []byte(s), nil
}

func hasMinRole(role, required string) bool {
	rVal, rOk := roleOrder[role]
	reqVal, reqOk := roleOrder[required]
	return rOk && reqOk && rVal >= reqVal
}

func verifyHS256JWT(token string, now time.Time) (*Claims, int, string) {
	secret, err := jwtSecret()
	if err != nil {
		return nil, http.StatusServiceUnavailable, err.Error()
	}
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, http.StatusUnauthorized, "malformed token"
	}
	hdrBytes, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, http.StatusUnauthorized, "invalid header"
	}
	var hdr struct {
		Alg string `json:"alg"`
	}
	if err := json.Unmarshal(hdrBytes, &hdr); err != nil || hdr.Alg != "HS256" {
		return nil, http.StatusUnauthorized, "unsupported algorithm"
	}
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(parts[0] + "." + parts[1]))
	expected := mac.Sum(nil)
	sig, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil || !hmac.Equal(expected, sig) {
		return nil, http.StatusUnauthorized, "invalid signature"
	}
	bodyBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, http.StatusUnauthorized, "invalid payload"
	}
	var claims Claims
	if err := json.Unmarshal(bodyBytes, &claims); err != nil {
		return nil, http.StatusUnauthorized, "invalid claims"
	}
	if claims.Sub == "" || claims.Exp <= now.Unix() {
		return nil, http.StatusUnauthorized, "token expired or missing subject"
	}
	if _, ok := roleOrder[claims.Role]; !ok {
		return nil, http.StatusForbidden, "unknown role"
	}
	return &claims, http.StatusOK, ""
}
