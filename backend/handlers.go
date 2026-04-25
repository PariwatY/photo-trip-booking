package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	mathrand "math/rand"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"
)

type handler struct{ db *sql.DB }

func newHandler(db *sql.DB) *handler { return &handler{db: db} }

// ── Utilities ─────────────────────────────────────────────────────────────────

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("writeJSON: %v", err)
	}
}

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, errResponse{Error: msg})
}

func genID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return fmt.Sprintf("%x", b)
}

// isValidHTTPSURL returns true only for http/https URLs (blocks javascript:, data:, etc.)
func isValidHTTPSURL(raw string) bool {
	if raw == "" {
		return true // empty is allowed (field is optional)
	}
	lower := strings.ToLower(strings.TrimSpace(raw))
	return strings.HasPrefix(lower, "https://") || strings.HasPrefix(lower, "http://")
}

func withCORS(next http.Handler) http.Handler {
	// Allow only the configured frontend origin; fall back to localhost for dev.
	allowedOrigin := os.Getenv("FRONTEND_ORIGIN")
	if allowedOrigin == "" {
		allowedOrigin = "http://localhost:3000"
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == allowedOrigin {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type,Authorization")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		// Security headers
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		w.Header().Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// ── Rate Limiter ──────────────────────────────────────────────────────────────

type rateLimiter struct {
	mu      sync.Mutex
	entries map[string]*rateEntry
	max     int
	window  time.Duration
}

type rateEntry struct {
	count     int
	windowEnd time.Time
}

func newRateLimiter(max int, window time.Duration) *rateLimiter {
	rl := &rateLimiter{entries: make(map[string]*rateEntry), max: max, window: window}
	go rl.cleanup()
	return rl
}

func (rl *rateLimiter) Allow(key string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	now := time.Now()
	e, ok := rl.entries[key]
	if !ok || now.After(e.windowEnd) {
		rl.entries[key] = &rateEntry{count: 1, windowEnd: now.Add(rl.window)}
		return true
	}
	if e.count >= rl.max {
		return false
	}
	e.count++
	return true
}

func (rl *rateLimiter) cleanup() {
	for range time.Tick(5 * time.Minute) {
		rl.mu.Lock()
		now := time.Now()
		for k, e := range rl.entries {
			if now.After(e.windowEnd) {
				delete(rl.entries, k)
			}
		}
		rl.mu.Unlock()
	}
}

// Global auth rate limiter: 10 attempts per IP per minute.
var authLimiter = newRateLimiter(10, time.Minute)

// General API rate limiter: 120 requests per IP per minute.
var apiLimiter = newRateLimiter(120, time.Minute)

func clientIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		return strings.TrimSpace(strings.SplitN(xff, ",", 2)[0])
	}
	return r.RemoteAddr
}

func withAuthRateLimit(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !authLimiter.Allow(clientIP(r)) {
			writeErr(w, http.StatusTooManyRequests, "too many requests — try again later")
			return
		}
		next(w, r)
	}
}

func withAPIRateLimit(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !apiLimiter.Allow(clientIP(r)) {
			writeErr(w, http.StatusTooManyRequests, "too many requests — try again later")
			return
		}
		next(w, r)
	}
}

// ── Input size constants ──────────────────────────────────────────────────────

const (
	maxTitleLen          = 255
	maxDescLen           = 2000
	maxContactNameLen    = 100
	maxContactEmailLen   = 254 // RFC 5321
	maxContactPhoneLen   = 30
	maxDestinationLen    = 255
	maxSpecialReqLen     = 1000
	maxNoteLen           = 500
)

func strLimit(s string, max int) bool { return len(s) <= max }

// ── Models ────────────────────────────────────────────────────────────────────

// GET /api/models
func (h *handler) listModels(w http.ResponseWriter, r *http.Request) {
	models, err := dbListModels(h.db)
	if err != nil {
		log.Printf("listModels: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	writeJSON(w, 200, models)
}

// GET /api/models/{id}
func (h *handler) getModel(w http.ResponseWriter, r *http.Request) {
	m, err := dbGetModel(h.db, r.PathValue("id"))
	if err != nil {
		log.Printf("getModel: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	if m == nil {
		writeErr(w, 404, "model not found")
		return
	}
	writeJSON(w, 200, m)
}

// POST /api/models
func (h *handler) createModel(w http.ResponseWriter, r *http.Request) {
	var m Model
	if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
		writeErr(w, 400, "invalid JSON")
		return
	}
	if m.Name == "" {
		writeErr(w, 400, "name is required")
		return
	}
	if !isValidHTTPSURL(m.Avatar) {
		writeErr(w, 400, "avatar must be a valid http/https URL")
		return
	}
	for _, u := range m.Lookbook {
		if !isValidHTTPSURL(u) {
			writeErr(w, 400, "lookbook items must be valid http/https URLs")
			return
		}
	}
	for _, p := range m.Portfolio {
		if !isValidHTTPSURL(p.URL) {
			writeErr(w, 400, "portfolio URLs must be valid http/https URLs")
			return
		}
	}
	if m.ID == "" {
		m.ID = genID()
	}
	m.CurrentBookings = 0
	if m.Styles == nil {
		m.Styles = []string{}
	}
	if m.Languages == nil {
		m.Languages = []string{}
	}
	if m.Lookbook == nil {
		m.Lookbook = []string{}
	}
	if m.Portfolio == nil {
		m.Portfolio = []PortfolioImage{}
	}
	if err := dbCreateModel(h.db, &m); err != nil {
		log.Printf("createModel: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	writeJSON(w, 201, m)
}

// PUT /api/models/{id}
func (h *handler) updateModel(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	existing, err := dbGetModel(h.db, id)
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if existing == nil {
		writeErr(w, 404, "model not found")
		return
	}
	var m Model
	if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
		writeErr(w, 400, "invalid JSON")
		return
	}
	if !isValidHTTPSURL(m.Avatar) {
		writeErr(w, 400, "avatar must be a valid http/https URL")
		return
	}
	for _, u := range m.Lookbook {
		if !isValidHTTPSURL(u) {
			writeErr(w, 400, "lookbook items must be valid http/https URLs")
			return
		}
	}
	for _, p := range m.Portfolio {
		if !isValidHTTPSURL(p.URL) {
			writeErr(w, 400, "portfolio URLs must be valid http/https URLs")
			return
		}
	}
	m.ID = id
	m.CurrentBookings = existing.CurrentBookings
	if err := dbUpdateModel(h.db, &m); err != nil {
		log.Printf("updateModel: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	updated, _ := dbGetModel(h.db, id)
	writeJSON(w, 200, updated)
}

// DELETE /api/models/{id}
func (h *handler) deleteModel(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	existing, err := dbGetModel(h.db, id)
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if existing == nil {
		writeErr(w, 404, "model not found")
		return
	}
	if err := dbDeleteModel(h.db, id); err != nil {
		log.Printf("deleteModel: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// PUT /api/models/{id}/slots
func (h *handler) updateSlots(w http.ResponseWriter, r *http.Request) {
	var req updateSlotsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeErr(w, 400, "invalid JSON")
		return
	}
	if req.MaxPhotographers < 1 {
		req.MaxPhotographers = 1
	}
	m, err := dbUpdateSlots(h.db, r.PathValue("id"), req.MaxPhotographers)
	if err != nil {
		log.Printf("updateSlots: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	if m == nil {
		writeErr(w, 404, "model not found")
		return
	}
	writeJSON(w, 200, m)
}

// ── Bookings ──────────────────────────────────────────────────────────────────

// GET /api/bookings?modelId=xxx
func (h *handler) listBookings(w http.ResponseWriter, r *http.Request) {
	bookings, err := dbListBookings(h.db, r.URL.Query().Get("modelId"))
	if err != nil {
		log.Printf("listBookings: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	writeJSON(w, 200, bookings)
}

// POST /api/bookings
func (h *handler) createBooking(w http.ResponseWriter, r *http.Request) {
	var b Booking
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		writeErr(w, 400, "invalid JSON")
		return
	}
	if b.ModelID == "" {
		writeErr(w, 400, "modelId is required")
		return
	}
	m, err := dbGetModel(h.db, b.ModelID)
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if m == nil {
		writeErr(w, 404, "model not found")
		return
	}
	if m.CurrentBookings >= m.MaxPhotographers {
		writeErr(w, 409, "model is fully booked")
		return
	}

	// Loyalty: get authenticated user and handle discount
	c, _ := tokenFromRequest(r)
	if c != nil && b.UseDiscount {
		user, _ := dbGetUserByID(h.db, c.UserID)
		if user != nil && user.DiscountAvailable {
			b.DiscountApplied = true
			_ = dbUseDiscount(h.db, c.UserID)
		}
	}

	b.ID = genID()
	b.Status = "pending"
	if err := dbCreateBooking(h.db, &b); err != nil {
		log.Printf("createBooking: %v", err)
		writeErr(w, 500, "database error")
		return
	}

	// Loyalty: increment count and possibly award next discount
	if c != nil {
		if _, err := dbIncrementLoyalty(h.db, c.UserID); err != nil {
			log.Printf("incrementLoyalty: %v", err)
		}
	}

	created, _ := dbGetBooking(h.db, b.ID)

	// Attach updated loyalty info to response
	type bookingWithLoyalty struct {
		*Booking
		Loyalty *loyaltyResponse `json:"loyalty,omitempty"`
	}
	resp := bookingWithLoyalty{Booking: created}
	if c != nil {
		if user, _ := dbGetUserByID(h.db, c.UserID); user != nil {
			progress := user.LoyaltyCount % 10
			resp.Loyalty = &loyaltyResponse{
				LoyaltyCount:      user.LoyaltyCount,
				DiscountAvailable: user.DiscountAvailable,
				NextMilestone:     10 - progress,
				Progress:          progress,
			}
		}
	}
	writeJSON(w, 201, resp)
}

// GET /api/bookings/{id}
func (h *handler) getBooking(w http.ResponseWriter, r *http.Request) {
	b, err := dbGetBooking(h.db, r.PathValue("id"))
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if b == nil {
		writeErr(w, 404, "booking not found")
		return
	}
	writeJSON(w, 200, b)
}

// PUT /api/bookings/{id}
func (h *handler) updateBooking(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	existing, err := dbGetBooking(h.db, id)
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if existing == nil {
		writeErr(w, 404, "booking not found")
		return
	}
	var b Booking
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		writeErr(w, 400, "invalid JSON")
		return
	}
	b.ID = id
	b.ModelID = existing.ModelID
	if err := dbUpdateBooking(h.db, &b); err != nil {
		log.Printf("updateBooking: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	updated, _ := dbGetBooking(h.db, id)
	writeJSON(w, 200, updated)
}

// DELETE /api/bookings/{id}
func (h *handler) deleteBooking(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	existing, err := dbGetBooking(h.db, id)
	if err != nil {
		writeErr(w, 500, "database error")
		return
	}
	if existing == nil {
		writeErr(w, 404, "booking not found")
		return
	}
	if err := dbDeleteBooking(h.db, id); err != nil {
		log.Printf("deleteBooking: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// ── Auth handlers ─────────────────────────────────────────────────────────────

var thaiMobileRe = regexp.MustCompile(`^(\+66|0)(6|8|9)\d{8}$`)

// genOTPRef returns a short 4-character uppercase alphanumeric reference code.
func genOTPRef() string {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	for i := range b {
		b[i] = chars[int(b[i])%len(chars)]
	}
	return string(b)
}

// POST /api/auth/register
func (h *handler) register(w http.ResponseWriter, r *http.Request) {
var req registerRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
req.FirstName = strings.TrimSpace(req.FirstName)
req.LastName = strings.TrimSpace(req.LastName)
req.Mobile = strings.TrimSpace(req.Mobile)
if req.FirstName == "" {
writeErr(w, 400, "กรุณากรอกชื่อ")
return
}
if len(req.FirstName) > 100 {
writeErr(w, 400, "ชื่อยาวเกินไป")
return
}
if req.LastName == "" {
writeErr(w, 400, "กรุณากรอกนามสกุล")
return
}
if len(req.LastName) > 100 {
writeErr(w, 400, "นามสกุลยาวเกินไป")
return
}
if req.Email == "" || req.Password == "" {
writeErr(w, 400, "email and password are required")
return
}
if req.Mobile == "" {
writeErr(w, 400, "กรุณากรอกเบอร์โทรศัพท์")
return
}
if !thaiMobileRe.MatchString(req.Mobile) {
writeErr(w, 400, "เบอร์โทรศัพท์ไม่ถูกต้อง รองรับเบอร์ไทย 06x/08x/09x หรือ +66")
return
}
if len(req.Password) < 8 {
writeErr(w, 400, "password must be at least 8 characters")
return
}
existing, _ := dbGetUserByEmail(h.db, req.Email)
if existing != nil {
writeErr(w, 409, "registration could not be completed")
return
}
hash, err := hashPassword(req.Password)
if err != nil {
writeErr(w, 500, "server error")
return
}
user, err := dbCreateUser(h.db, req.Email, hash, req.FirstName, req.LastName, req.Mobile, RoleNormalUser)
if err != nil {
log.Printf("register: %v", err)
writeErr(w, 500, "database error")
return
}
token, err := generateToken(user.ID, user.Email, user.Role)
if err != nil {
writeErr(w, 500, "could not generate token")
return
}
writeJSON(w, 201, loginResponse{Token: token, User: *user})
}

// POST /api/auth/login
func (h *handler) login(w http.ResponseWriter, r *http.Request) {
var req loginRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
user, err := dbGetUserByEmail(h.db, req.Email)
if err != nil {
log.Printf("login: %v", err)
writeErr(w, 500, "database error")
return
}
if user == nil || !checkPassword(user.PasswordHash, req.Password) {
ip := r.RemoteAddr
if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
ip = strings.SplitN(xff, ",", 2)[0]
}
log.Printf("SECURITY: failed login attempt for email=%q ip=%s", req.Email, strings.TrimSpace(ip))
writeErr(w, 401, "invalid email or password")
return
}

// Generate 6-digit OTP
otp := fmt.Sprintf("%06d", mathrand.Intn(1000000))
otpRef := genOTPRef()
hashedOTP, err := hashPassword(otp)
if err != nil {
writeErr(w, 500, "server error")
return
}
if err := dbSetOTP(h.db, user.ID, hashedOTP, otpRef, time.Now().Add(10*time.Minute)); err != nil {
log.Printf("login: dbSetOTP: %v", err)
writeErr(w, 500, "database error")
return
}
if err := sendOTPEmail(user.Email, otp, otpRef); err != nil {
log.Printf("login: sendOTPEmail: %v", err)
}

pendingToken, err := generatePendingToken(user.ID)
if err != nil {
writeErr(w, 500, "could not generate token")
return
}
writeJSON(w, 200, loginStepOneResponse{
OTPRequired:  true,
PendingToken: pendingToken,
OTPRef:       otpRef,
Message:      "OTP ถูกส่งไปยังอีเมลของคุณแล้ว",
})
}

// POST /api/auth/login/verify-otp
func (h *handler) verifyOTP(w http.ResponseWriter, r *http.Request) {
var req verifyOTPRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.PendingToken == "" || req.OTP == "" {
writeErr(w, 400, "pendingToken and otp are required")
return
}

userID, err := parsePendingToken(req.PendingToken)
if err != nil {
writeErr(w, 401, "token ไม่ถูกต้องหรือหมดอายุ")
return
}

user, err := dbGetUserByID(h.db, userID)
if err != nil || user == nil {
writeErr(w, 401, "ไม่พบผู้ใช้")
return
}

storedHash, _, expiresAt, err := dbGetOTPData(h.db, userID)
if err != nil || storedHash == "" {
writeErr(w, 401, "OTP ไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่")
return
}
if expiresAt == nil || time.Now().After(*expiresAt) {
_ = dbClearOTP(h.db, userID)
writeErr(w, 401, "OTP หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่")
return
}
if !checkPassword(storedHash, req.OTP) {
writeErr(w, 401, "OTP ไม่ถูกต้อง")
return
}

_ = dbClearOTP(h.db, userID)

token, err := generateToken(user.ID, user.Email, user.Role)
if err != nil {
writeErr(w, 500, "could not generate token")
return
}
writeJSON(w, 200, loginResponse{Token: token, User: *user})
}

// GET /api/auth/me
func (h *handler) me(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, 401, "unauthorized")
return
}
user, err := dbGetUserByID(h.db, c.UserID)
if err != nil || user == nil {
writeErr(w, 404, "user not found")
return
}
writeJSON(w, 200, user)
}

// ── User management (SUPER_ADMIN) ─────────────────────────────────────────────

// GET /api/users
func (h *handler) listUsers(w http.ResponseWriter, r *http.Request) {
users, err := dbListUsers(h.db)
if err != nil {
log.Printf("listUsers: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, users)
}

// GET /api/users/search?q=xxx
func (h *handler) searchUsers(w http.ResponseWriter, r *http.Request) {
q := r.URL.Query().Get("q")
if len(q) < 3 {
writeJSON(w, 200, []*User{})
return
}
users, err := dbSearchUsers(h.db, q, 10)
if err != nil {
log.Printf("searchUsers: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, users)
}

// POST /api/users  (ADMIN: can only create NORMAL_USER; SUPER_ADMIN: any role)
func (h *handler) adminCreateUser(w http.ResponseWriter, r *http.Request) {
requester, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
var req adminCreateUserRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.Email == "" || req.Password == "" {
writeErr(w, 400, "email and password are required")
return
}
if len(req.Password) < 8 {
writeErr(w, 400, "password must be at least 8 characters")
return
}
if req.Role == "" {
req.Role = RoleNormalUser
}
if requester.Role == RoleAdmin && req.Role != RoleNormalUser {
writeErr(w, 403, "admin can only create NORMAL_USER accounts")
return
}
if req.Role != RoleSuperAdmin && req.Role != RoleAdmin && req.Role != RoleNormalUser {
writeErr(w, 400, "invalid role")
return
}
existing, _ := dbGetUserByEmail(h.db, req.Email)
if existing != nil {
writeErr(w, 409, "registration could not be completed")
return
}
hash, err := hashPassword(req.Password)
if err != nil {
writeErr(w, 500, "server error")
return
}
user, err := dbCreateUser(h.db, req.Email, hash, "", "", "", req.Role)
if err != nil {
log.Printf("adminCreateUser: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 201, user)
}

// PUT /api/users/{id}/role
func (h *handler) updateUserRole(w http.ResponseWriter, r *http.Request) {
id := r.PathValue("id")
var req updateRoleRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.Role != RoleSuperAdmin && req.Role != RoleAdmin && req.Role != RoleNormalUser {
writeErr(w, 400, "invalid role")
return
}
user, err := dbUpdateUserRole(h.db, id, req.Role)
if err != nil {
log.Printf("updateUserRole: %v", err)
writeErr(w, 500, "database error")
return
}
if user == nil {
writeErr(w, 404, "user not found")
return
}
writeJSON(w, 200, user)
}

// DELETE /api/users/{id}
func (h *handler) deleteUser(w http.ResponseWriter, r *http.Request) {
id := r.PathValue("id")
// Prevent self-deletion
c, _ := tokenFromRequest(r)
if c != nil && c.UserID == id {
writeErr(w, 400, "cannot delete yourself")
return
}
if err := dbDeleteUser(h.db, id); err != nil {
log.Printf("deleteUser: %v", err)
writeErr(w, 500, "database error")
return
}
w.WriteHeader(http.StatusNoContent)
}

// GET /api/auth/loyalty
func (h *handler) loyalty(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
user, err := dbGetUserByID(h.db, c.UserID)
if err != nil || user == nil {
writeErr(w, 404, "user not found")
return
}
progress := user.LoyaltyCount % 10
writeJSON(w, 200, loyaltyResponse{
LoyaltyCount:      user.LoyaltyCount,
DiscountAvailable: user.DiscountAvailable,
NextMilestone:     10 - progress,
Progress:          progress,
})
}

// ── Photo Sessions ────────────────────────────────────────────────────────────

// GET /api/trips
func (h *handler) listTrips(w http.ResponseWriter, r *http.Request) {
sessions, err := dbListTrips(h.db)
if err != nil {
log.Printf("listTrips: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, sessions)
}

// GET /api/trips/{id}
func (h *handler) getTrip(w http.ResponseWriter, r *http.Request) {
id := r.PathValue("id")
ps, err := dbGetTrip(h.db, id)
if err != nil {
log.Printf("getTrip: %v", err)
writeErr(w, 500, "database error")
return
}
if ps == nil {
writeErr(w, 404, "session not found")
return
}
// Hydrate models
if len(ps.ModelIDs) > 0 {
for _, mid := range ps.ModelIDs {
m, err := dbGetModel(h.db, mid)
if err == nil && m != nil {
ps.Models = append(ps.Models, m)
}
}
}
writeJSON(w, 200, ps)
}

// POST /api/trips
func (h *handler) createTrip(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
var req createTripRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.Title == "" || req.StartDate == "" || req.EndDate == "" {
writeErr(w, 400, "title, startDate and endDate are required")
return
}
if !isValidHTTPSURL(req.BannerImage) {
writeErr(w, 400, "bannerImage must be a valid http/https URL")
return
}
if !strLimit(req.Title, maxTitleLen) || !strLimit(req.Description, maxDescLen) ||
	!strLimit(req.Location, maxDestinationLen) {
writeErr(w, 400, "one or more fields exceed maximum allowed length")
return
}
if req.MaxPhotographers <= 0 {
req.MaxPhotographers = 10
}
if req.ModelIDs == nil {
req.ModelIDs = []string{}
}
ps := &Trip{
ID:                   genID(),
Title:                req.Title,
Description:          req.Description,
BannerImage:          req.BannerImage,
StartDate:            req.StartDate,
EndDate:              req.EndDate,
Location:             req.Location,
PricePerPhotographer: req.PricePerPhotographer,
MaxPhotographers:     req.MaxPhotographers,
Status:               "open",
ModelIDs:             req.ModelIDs,
CreatedBy:            c.UserID,
}
if err := dbCreateSession(h.db, ps); err != nil {
log.Printf("createTrip: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 201, ps)
}

// PUT /api/trips/{id}
func (h *handler) updateTrip(w http.ResponseWriter, r *http.Request) {
id := r.PathValue("id")
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
ps, err := dbGetTrip(h.db, id)
if err != nil {
writeErr(w, 500, "database error")
return
}
if ps == nil {
writeErr(w, 404, "session not found")
return
}
// ADMIN can only update trips they created; SUPER_ADMIN can update any trip
if c.Role == RoleAdmin && ps.CreatedBy != c.UserID {
writeErr(w, http.StatusForbidden, "you can only modify your own trips")
return
}
var req createTripRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.Title != "" {
ps.Title = req.Title
}
if req.Description != "" {
ps.Description = req.Description
}
ps.BannerImage = req.BannerImage
if req.StartDate != "" {
ps.StartDate = req.StartDate
}
if req.EndDate != "" {
ps.EndDate = req.EndDate
}
if req.Location != "" {
ps.Location = req.Location
}
if req.PricePerPhotographer >= 0 {
ps.PricePerPhotographer = req.PricePerPhotographer
}
if req.MaxPhotographers > 0 {
ps.MaxPhotographers = req.MaxPhotographers
}
if req.ModelIDs != nil {
ps.ModelIDs = req.ModelIDs
}
if err := dbUpdateTrip(h.db, ps); err != nil {
log.Printf("updateTrip: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, ps)
}

// DELETE /api/trips/{id}
func (h *handler) deleteTrip(w http.ResponseWriter, r *http.Request) {
id := r.PathValue("id")
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
ps, err := dbGetTrip(h.db, id)
if err != nil {
writeErr(w, 500, "database error")
return
}
if ps == nil {
writeErr(w, 404, "session not found")
return
}
// ADMIN can only delete trips they created; SUPER_ADMIN can delete any trip
if c.Role == RoleAdmin && ps.CreatedBy != c.UserID {
writeErr(w, http.StatusForbidden, "you can only delete your own trips")
return
}
if err := dbDeleteTrip(h.db, id); err != nil {
log.Printf("deleteTrip: %v", err)
writeErr(w, 500, "database error")
return
}
w.WriteHeader(http.StatusNoContent)
}

// POST /api/trips/{id}/book
func (h *handler) bookTrip(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
sessionID := r.PathValue("id")
ps, err := dbGetTrip(h.db, sessionID)
if err != nil || ps == nil {
writeErr(w, 404, "session not found")
return
}
if ps.Status != "open" {
writeErr(w, 400, "session is not open for booking")
return
}
var req bookTripRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.ContactName == "" || req.ContactEmail == "" {
writeErr(w, 400, "contactName and contactEmail are required")
return
}
// Input size limits
if !strLimit(req.ContactName, maxContactNameLen) || !strLimit(req.ContactEmail, maxContactEmailLen) ||
	!strLimit(req.ContactPhone, maxContactPhoneLen) || !strLimit(req.SpecialRequests, maxSpecialReqLen) {
writeErr(w, 400, "one or more fields exceed maximum allowed length")
return
}
if req.NumPhotographers <= 0 {
req.NumPhotographers = 1
}
// Apply special price if one exists for this user
effectivePrice := ps.PricePerPhotographer
if ov, _ := dbGetPriceOverride(h.db, sessionID, c.UserID); ov != nil {
effectivePrice = ov.SpecialPrice
}
sb := &TripBooking{
ID:               genID(),
TripID:        sessionID,
UserID:           c.UserID,
ContactName:      req.ContactName,
ContactEmail:     req.ContactEmail,
ContactPhone:     req.ContactPhone,
NumPhotographers: req.NumPhotographers,
SpecialRequests:  req.SpecialRequests,
Status:           "pending",
PricePaid:        effectivePrice,
}
if err := dbCreateTripBooking(h.db, sb); err != nil {
if err.Error() == "not enough slots available" {
writeErr(w, 400, "not enough slots available")
return
}
log.Printf("bookTrip: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 201, sb)
}

// GET /api/trips/{id}/bookings
func (h *handler) listTripBookings(w http.ResponseWriter, r *http.Request) {
sessionID := r.PathValue("id")
bookings, err := dbListTripBookings(h.db, sessionID)
if err != nil {
log.Printf("listTripBookings: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, bookings)
}

// PUT /api/trips/{id}/bookings/{bookingId}
func (h *handler) updateTripBookingStatus(w http.ResponseWriter, r *http.Request) {
bookingID := r.PathValue("bookingId")
tripID := r.PathValue("id")
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
// ADMIN can only update bookings on trips they created
if c.Role == RoleAdmin {
ps, err := dbGetTrip(h.db, tripID)
if err != nil || ps == nil {
writeErr(w, 404, "trip not found")
return
}
if ps.CreatedBy != c.UserID {
writeErr(w, http.StatusForbidden, "you can only manage bookings on your own trips")
return
}
}
var body struct {
Status string `json:"status"`
}
if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
writeErr(w, 400, "invalid request body")
return
}
allowed := map[string]bool{"pending": true, "confirmed": true, "cancelled": true}
if !allowed[body.Status] {
writeErr(w, 400, "invalid status; must be pending, confirmed, or cancelled")
return
}
if err := dbUpdateTripBookingStatus(h.db, bookingID, body.Status); err != nil {
writeErr(w, 404, "booking not found")
return
}
log.Printf("AUDIT: user=%s updated trip booking=%s status=%s", c.UserID, bookingID, body.Status)
writeJSON(w, 200, map[string]string{"status": body.Status})
}

// GET /api/trips/bookings/mine
func (h *handler) listMyTripBookings(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
bookings, err := dbListMyTripBookings(h.db, c.UserID)
if err != nil {
log.Printf("listMyTripBookings: %v", err)
writeErr(w, 500, "database error")
return
}

// Enrich each booking with trip info
type enriched struct {
*TripBooking
Trip *Trip `json:"trip,omitempty"`
}
out := make([]enriched, 0, len(bookings))
for _, b := range bookings {
e := enriched{TripBooking: b}
if t, err := dbGetTrip(h.db, b.TripID); err == nil && t != nil {
e.Trip = t
}
out = append(out, e)
}
writeJSON(w, 200, out)
}

// GET /api/trips/{id}/my-price
func (h *handler) getMyTripPrice(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
tripID := r.PathValue("id")
ps, err := dbGetTrip(h.db, tripID)
if err != nil || ps == nil {
writeErr(w, 404, "trip not found")
return
}
type priceResp struct {
RegularPrice    float64 `json:"regularPrice"`
EffectivePrice  float64 `json:"effectivePrice"`
HasSpecialPrice bool    `json:"hasSpecialPrice"`
Note            string  `json:"note"`
}
resp := priceResp{
RegularPrice:   ps.PricePerPhotographer,
EffectivePrice: ps.PricePerPhotographer,
}
if ov, _ := dbGetPriceOverride(h.db, tripID, c.UserID); ov != nil {
resp.EffectivePrice   = ov.SpecialPrice
resp.HasSpecialPrice  = true
resp.Note             = ov.Note
}
writeJSON(w, 200, resp)
}

// GET /api/trips/{id}/price-overrides
func (h *handler) listPriceOverrides(w http.ResponseWriter, r *http.Request) {
tripID := r.PathValue("id")
overrides, err := dbListPriceOverrides(h.db, tripID)
if err != nil {
log.Printf("listPriceOverrides: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, overrides)
}

// POST /api/trips/{id}/price-overrides
func (h *handler) upsertPriceOverride(w http.ResponseWriter, r *http.Request) {
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
tripID := r.PathValue("id")
var req priceOverrideRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.UserEmail == "" || req.SpecialPrice < 0 {
writeErr(w, 400, "userEmail and specialPrice are required")
return
}
var userID string
err = h.db.QueryRow(`SELECT id FROM users WHERE email = ?`, req.UserEmail).Scan(&userID)
if err == sql.ErrNoRows {
writeErr(w, 404, "user not found — ตรวจสอบ email ให้ถูกต้อง")
return
}
if err != nil {
writeErr(w, 500, "database error")
return
}
o := &TripPriceOverride{
ID:           genID(),
TripID:       tripID,
UserID:       userID,
UserEmail:    req.UserEmail,
SpecialPrice: req.SpecialPrice,
Note:         req.Note,
CreatedBy:    c.UserID,
}
if err := dbUpsertPriceOverride(h.db, o); err != nil {
log.Printf("upsertPriceOverride: %v", err)
writeErr(w, 500, "database error")
return
}
writeJSON(w, 200, o)
}

// DELETE /api/trips/{id}/price-overrides/{userId}
func (h *handler) deletePriceOverride(w http.ResponseWriter, r *http.Request) {
tripID := r.PathValue("id")
userID := r.PathValue("userId")
c, err := tokenFromRequest(r)
if err != nil {
writeErr(w, http.StatusUnauthorized, "unauthorized")
return
}
// ADMIN can only delete overrides on trips they created
if c.Role == RoleAdmin {
ps, err := dbGetTrip(h.db, tripID)
if err != nil || ps == nil {
writeErr(w, 404, "trip not found")
return
}
if ps.CreatedBy != c.UserID {
writeErr(w, http.StatusForbidden, "you can only manage price overrides on your own trips")
return
}
}
if err := dbDeletePriceOverride(h.db, tripID, userID); err != nil {
log.Printf("deletePriceOverride: %v", err)
writeErr(w, 500, "database error")
return
}
log.Printf("AUDIT: user=%s deleted price override tripID=%s targetUserID=%s", c.UserID, tripID, userID)
w.WriteHeader(http.StatusNoContent)
}
