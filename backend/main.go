package main

import (
	"log"
	"net/http"
	"os"
)

func main() {
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "./girltrip.db"
	}

	db, err := initDB(dbPath)
	if err != nil {
		log.Fatalf("init db: %v", err)
	}
	defer db.Close()

	if err := seedIfEmpty(db); err != nil {
		log.Fatalf("seed: %v", err)
	}

	h := newHandler(db)
	mux := http.NewServeMux()

	// ── Models CRUD ──────────────────────────────────────────────────────
	mux.HandleFunc("GET /api/models", h.listModels)
	mux.HandleFunc("POST /api/models", h.createModel)
	mux.HandleFunc("GET /api/models/{id}", h.getModel)
	mux.HandleFunc("PUT /api/models/{id}", h.updateModel)
	mux.HandleFunc("DELETE /api/models/{id}", h.deleteModel)
	mux.HandleFunc("PUT /api/models/{id}/slots", h.updateSlots)

	// ── Bookings CRUD ────────────────────────────────────────────────────
	mux.HandleFunc("GET /api/bookings", h.listBookings)
	mux.HandleFunc("POST /api/bookings", h.createBooking)
	mux.HandleFunc("GET /api/bookings/{id}", h.getBooking)
	mux.HandleFunc("PUT /api/bookings/{id}", h.updateBooking)
	mux.HandleFunc("DELETE /api/bookings/{id}", h.deleteBooking)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := ":" + port
	log.Printf("GirlTrip API  →  http://localhost%s", addr)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}
