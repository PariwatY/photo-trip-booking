package main

import (
	"errors"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

var jwtSecret = func() []byte {
	s := os.Getenv("SESSION_SECRET")
	if s == "" {
		if os.Getenv("APP_ENV") == "production" {
			log.Fatal("SESSION_SECRET must be set in production")
		}
		log.Println("WARNING: SESSION_SECRET is not set — using insecure default (development only)")
		s = "dev-secret-change-in-production"
	}
	return []byte(s)
}()

// ── Password ──────────────────────────────────────────────────────────────────

func hashPassword(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	return string(b), err
}

func checkPassword(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// ── JWT ───────────────────────────────────────────────────────────────────────

type claims struct {
	UserID string `json:"userId"`
	Email  string `json:"email"`
	Role   Role   `json:"role"`
	jwt.RegisteredClaims
}

func generateToken(userID, email string, role Role) (string, error) {
	c := claims{
		UserID: userID,
		Email:  email,
		Role:   role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, c).SignedString(jwtSecret)
}

func parseToken(tokenStr string) (*claims, error) {
	tok, err := jwt.ParseWithClaims(tokenStr, &claims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return jwtSecret, nil
	})
	if err != nil {
		return nil, err
	}
	c, ok := tok.Claims.(*claims)
	if !ok || !tok.Valid {
		return nil, errors.New("invalid token")
	}
	return c, nil
}

func tokenFromRequest(r *http.Request) (*claims, error) {
	// Try Authorization header first
	auth := r.Header.Get("Authorization")
	if strings.HasPrefix(auth, "Bearer ") {
		return parseToken(strings.TrimPrefix(auth, "Bearer "))
	}
	// Fall back to cookie
	cookie, err := r.Cookie("session")
	if err != nil {
		return nil, errors.New("no token")
	}
	return parseToken(cookie.Value)
}

// ── Pending (OTP) Token ───────────────────────────────────────────────────────

const pendingTokenExpiry = 10 * time.Minute

func generatePendingToken(userID string) (string, error) {
	now := time.Now()
	c := jwt.MapClaims{
		"userId":  userID,
		"pending": true,
		"iat":     now.Unix(),
		"exp":     now.Add(pendingTokenExpiry).Unix(),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, c).SignedString(jwtSecret)
}

func parsePendingToken(tokenStr string) (userID string, err error) {
	tok, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return jwtSecret, nil
	})
	if err != nil || !tok.Valid {
		return "", errors.New("invalid token")
	}
	mc, ok := tok.Claims.(jwt.MapClaims)
	if !ok {
		return "", errors.New("invalid claims")
	}
	if pending, _ := mc["pending"].(bool); !pending {
		return "", errors.New("not a pending token")
	}
	userID, _ = mc["userId"].(string)
	if userID == "" {
		return "", errors.New("missing userId")
	}
	return userID, nil
}

// ── Middleware ────────────────────────────────────────────────────────────────

func requireRole(roles ...Role) func(http.HandlerFunc) http.HandlerFunc {
	allowed := make(map[Role]bool, len(roles))
	for _, r := range roles {
		allowed[r] = true
	}
	return func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			c, err := tokenFromRequest(r)
			if err != nil {
				writeErr(w, http.StatusUnauthorized, "unauthorized")
				return
			}
			if !allowed[c.Role] {
				writeErr(w, http.StatusForbidden, "forbidden")
				return
			}
			next(w, r)
		}
	}
}
