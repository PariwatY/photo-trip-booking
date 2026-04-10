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
	mux.HandleFunc("POST /api/auth/register", h.register)
	mux.HandleFunc("POST /api/auth/login", h.login)
	mux.HandleFunc("GET /api/auth/me", h.me)
	mux.HandleFunc("GET /api/auth/loyalty", h.loyalty)

	// ── User management (SUPER_ADMIN only) ───────────────────────────────
	superAdmin := requireRole(RoleSuperAdmin)
	mux.HandleFunc("GET /api/users", superAdmin(h.listUsers))
	mux.HandleFunc("PUT /api/users/{id}/role", superAdmin(h.updateUserRole))
	mux.HandleFunc("DELETE /api/users/{id}", superAdmin(h.deleteUser))

	// ── Models CRUD (write: ADMIN+) ──────────────────────────────────────
	adminPlus := requireRole(RoleAdmin, RoleSuperAdmin)
	mux.HandleFunc("GET /api/models", h.listModels)
	mux.HandleFunc("POST /api/models", adminPlus(h.createModel))
	mux.HandleFunc("GET /api/models/{id}", h.getModel)
	mux.HandleFunc("PUT /api/models/{id}", adminPlus(h.updateModel))
	mux.HandleFunc("DELETE /api/models/{id}", adminPlus(h.deleteModel))
	mux.HandleFunc("PUT /api/models/{id}/slots", adminPlus(h.updateSlots))

	// ── Bookings CRUD (create: any auth; manage: ADMIN+) ─────────────────
	anyAuth := requireRole(RoleNormalUser, RoleAdmin, RoleSuperAdmin)
	mux.HandleFunc("GET /api/bookings", adminPlus(h.listBookings))
	mux.HandleFunc("POST /api/bookings", anyAuth(h.createBooking))
	mux.HandleFunc("GET /api/bookings/{id}", adminPlus(h.getBooking))
	mux.HandleFunc("PUT /api/bookings/{id}", adminPlus(h.updateBooking))
	mux.HandleFunc("DELETE /api/bookings/{id}", adminPlus(h.deleteBooking))

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := ":" + port
	log.Printf("GirlTrip API  →  http://localhost%s", addr)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}
