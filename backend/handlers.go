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
	b.ID = genID()
	b.Status = "pending"
	if err := dbCreateBooking(h.db, &b); err != nil {
		log.Printf("createBooking: %v", err)
		writeErr(w, 500, "database error")
		return
	}
	created, _ := dbGetBooking(h.db, b.ID)
	writeJSON(w, 201, created)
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
