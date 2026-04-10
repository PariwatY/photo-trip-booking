package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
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

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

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

// POST /api/auth/register
func (h *handler) register(w http.ResponseWriter, r *http.Request) {
var req registerRequest
if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
writeErr(w, 400, "invalid request")
return
}
if req.Email == "" || req.Password == "" {
writeErr(w, 400, "email and password are required")
return
}
if len(req.Password) < 6 {
writeErr(w, 400, "password must be at least 6 characters")
return
}
existing, _ := dbGetUserByEmail(h.db, req.Email)
if existing != nil {
writeErr(w, 409, "email already in use")
return
}
hash, err := hashPassword(req.Password)
if err != nil {
writeErr(w, 500, "server error")
return
}
user, err := dbCreateUser(h.db, req.Email, hash, RoleNormalUser)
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
writeErr(w, 401, "invalid email or password")
return
}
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
