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
	if err := seedSuperAdmin(db); err != nil {
		log.Fatalf("seed admin: %v", err)
	}

	h := newHandler(db)
	mux := http.NewServeMux()

	// ── Auth ─────────────────────────────────────────────────────────────
	mux.HandleFunc("POST /api/auth/register", withAuthRateLimit(h.register))
	mux.HandleFunc("POST /api/auth/login", withAuthRateLimit(h.login))
	mux.HandleFunc("POST /api/auth/login/verify-otp", withAuthRateLimit(h.verifyOTP))
	mux.HandleFunc("GET /api/auth/me", h.me)
	mux.HandleFunc("GET /api/auth/loyalty", h.loyalty)

	// ── User management (ADMIN+ for create; SUPER_ADMIN for manage) ─────────────
	superAdmin := requireRole(RoleSuperAdmin)
	adminPlus := requireRole(RoleAdmin, RoleSuperAdmin)
	mux.HandleFunc("GET /api/users", adminPlus(h.listUsers))
	mux.HandleFunc("GET /api/users/search", adminPlus(h.searchUsers))
	mux.HandleFunc("POST /api/users", adminPlus(h.adminCreateUser))
	mux.HandleFunc("PUT /api/users/{id}/role", superAdmin(h.updateUserRole))
	mux.HandleFunc("DELETE /api/users/{id}", superAdmin(h.deleteUser))

	// ── Models CRUD (write: ADMIN+) ──────────────────────────────────────
	mux.HandleFunc("GET /api/models", h.listModels)
	mux.HandleFunc("POST /api/models", adminPlus(h.createModel))
	mux.HandleFunc("GET /api/models/{id}", h.getModel)
	mux.HandleFunc("PUT /api/models/{id}", adminPlus(h.updateModel))
	mux.HandleFunc("DELETE /api/models/{id}", adminPlus(h.deleteModel))
	mux.HandleFunc("PUT /api/models/{id}/slots", adminPlus(h.updateSlots))

	// ── Bookings CRUD (create: any auth; manage: ADMIN+) ─────────────────
	anyAuth := requireRole(RoleNormalUser, RoleAdmin, RoleSuperAdmin)
	mux.HandleFunc("GET /api/bookings", adminPlus(h.listBookings))
	mux.HandleFunc("POST /api/bookings", withAPIRateLimit(anyAuth(h.createBooking)))
	mux.HandleFunc("GET /api/bookings/{id}", adminPlus(h.getBooking))
	mux.HandleFunc("PUT /api/bookings/{id}", adminPlus(h.updateBooking))
	mux.HandleFunc("DELETE /api/bookings/{id}", adminPlus(h.deleteBooking))

	// ── Photo Sessions (list/get: public; create/update/delete: ADMIN+; book: any auth) ──
	mux.HandleFunc("GET /api/trips", h.listTrips)
	mux.HandleFunc("POST /api/trips", adminPlus(h.createTrip))
	mux.HandleFunc("GET /api/trips/bookings/mine", anyAuth(h.listMyTripBookings))
	mux.HandleFunc("GET /api/trips/{id}", h.getTrip)
	mux.HandleFunc("PUT /api/trips/{id}", adminPlus(h.updateTrip))
	mux.HandleFunc("DELETE /api/trips/{id}", adminPlus(h.deleteTrip))
	mux.HandleFunc("POST /api/trips/{id}/book", withAPIRateLimit(anyAuth(h.bookTrip)))
	mux.HandleFunc("GET /api/trips/{id}/bookings", adminPlus(h.listTripBookings))
	mux.HandleFunc("PUT /api/trips/{id}/bookings/{bookingId}", adminPlus(h.updateTripBookingStatus))
	mux.HandleFunc("GET /api/trips/{id}/my-price", anyAuth(h.getMyTripPrice))
	mux.HandleFunc("GET /api/trips/{id}/price-overrides", adminPlus(h.listPriceOverrides))
	mux.HandleFunc("POST /api/trips/{id}/price-overrides", adminPlus(h.upsertPriceOverride))
	mux.HandleFunc("DELETE /api/trips/{id}/price-overrides/{userId}", adminPlus(h.deletePriceOverride))

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := ":" + port
	log.Printf("GirlTrip API  →  http://localhost%s", addr)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}
