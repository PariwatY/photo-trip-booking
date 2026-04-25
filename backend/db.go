package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	_ "modernc.org/sqlite"
)

// ── Initialisation ────────────────────────────────────────────────────────────

func initDB(path string) (*sql.DB, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, fmt.Errorf("open db: %w", err)
	}
	if _, err = db.Exec("PRAGMA journal_mode=WAL"); err != nil {
		return nil, err
	}
	if _, err = db.Exec("PRAGMA foreign_keys=ON"); err != nil {
		return nil, err
	}
	return db, migrate(db)
}

const schema = `
CREATE TABLE IF NOT EXISTS models (
    id                TEXT    PRIMARY KEY,
    name              TEXT    NOT NULL,
    avatar            TEXT    NOT NULL DEFAULT '',
    bio               TEXT    NOT NULL DEFAULT '',
    location          TEXT    NOT NULL DEFAULT '',
    base_city         TEXT    NOT NULL DEFAULT '',
    styles            TEXT    NOT NULL DEFAULT '[]',
    rate_per_day      REAL    NOT NULL DEFAULT 0,
    rating            REAL    NOT NULL DEFAULT 0,
    review_count      INTEGER NOT NULL DEFAULT 0,
    languages         TEXT    NOT NULL DEFAULT '[]',
    available         INTEGER NOT NULL DEFAULT 1,
    top_model         INTEGER NOT NULL DEFAULT 0,
    years_experience  INTEGER NOT NULL DEFAULT 0,
    lookbook          TEXT    NOT NULL DEFAULT '[]',
    max_photographers INTEGER NOT NULL DEFAULT 2,
    current_bookings  INTEGER NOT NULL DEFAULT 0,
    portfolio         TEXT    NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS bookings (
    id                TEXT     PRIMARY KEY,
    model_id          TEXT     NOT NULL REFERENCES models(id) ON DELETE CASCADE,
    contact_name      TEXT     NOT NULL DEFAULT '',
    contact_email     TEXT     NOT NULL DEFAULT '',
    contact_phone     TEXT     NOT NULL DEFAULT '',
    start_date        TEXT     NOT NULL DEFAULT '',
    end_date          TEXT     NOT NULL DEFAULT '',
    destination       TEXT     NOT NULL DEFAULT '',
    num_photographers INTEGER  NOT NULL DEFAULT 1,
    special_requests  TEXT     NOT NULL DEFAULT '',
    status            TEXT     NOT NULL DEFAULT 'pending',
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id                 TEXT     PRIMARY KEY,
    email              TEXT     NOT NULL UNIQUE,
    password_hash      TEXT     NOT NULL,
    role               TEXT     NOT NULL DEFAULT 'NORMAL_USER',
    loyalty_count      INTEGER  NOT NULL DEFAULT 0,
    discount_available INTEGER  NOT NULL DEFAULT 0,
    first_name         TEXT     NOT NULL DEFAULT '',
    last_name          TEXT     NOT NULL DEFAULT '',
    mobile             TEXT     NOT NULL DEFAULT '',
    otp_code           TEXT     NOT NULL DEFAULT '',
    otp_ref            TEXT     NOT NULL DEFAULT '',
    otp_expires_at     DATETIME,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trips (
    id                     TEXT     PRIMARY KEY,
    title                  TEXT     NOT NULL,
    description            TEXT     NOT NULL DEFAULT '',
    banner_image           TEXT     NOT NULL DEFAULT '',
    start_date             TEXT     NOT NULL DEFAULT '',
    end_date               TEXT     NOT NULL DEFAULT '',
    location               TEXT     NOT NULL DEFAULT '',
    price_per_photographer REAL     NOT NULL DEFAULT 0,
    max_photographers      INTEGER  NOT NULL DEFAULT 10,
    current_bookings       INTEGER  NOT NULL DEFAULT 0,
    status                 TEXT     NOT NULL DEFAULT 'open',
    model_ids              TEXT     NOT NULL DEFAULT '[]',
    created_by             TEXT     NOT NULL DEFAULT '',
    created_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_bookings (
    id                TEXT     PRIMARY KEY,
    trip_id        TEXT     NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    user_id           TEXT     NOT NULL DEFAULT '',
    contact_name      TEXT     NOT NULL DEFAULT '',
    contact_email     TEXT     NOT NULL DEFAULT '',
    contact_phone     TEXT     NOT NULL DEFAULT '',
    num_photographers INTEGER  NOT NULL DEFAULT 1,
    special_requests  TEXT     NOT NULL DEFAULT '',
    status            TEXT     NOT NULL DEFAULT 'pending',
    price_paid        REAL     NOT NULL DEFAULT 0,
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_price_overrides (
    id            TEXT     PRIMARY KEY,
    trip_id       TEXT     NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    user_id       TEXT     NOT NULL,
    user_email    TEXT     NOT NULL DEFAULT '',
    special_price REAL     NOT NULL,
    note          TEXT     NOT NULL DEFAULT '',
    created_by    TEXT     NOT NULL DEFAULT '',
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(trip_id, user_id)
);`

func migrate(db *sql.DB) error {
	if _, err := db.Exec(schema); err != nil {
		return err
	}
	// Safe column additions for existing databases
	for _, stmt := range []string{
		`ALTER TABLE users ADD COLUMN loyalty_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE users ADD COLUMN discount_available INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE users ADD COLUMN first_name TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE users ADD COLUMN last_name TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE users ADD COLUMN mobile TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE users ADD COLUMN otp_code TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE users ADD COLUMN otp_ref TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE users ADD COLUMN otp_expires_at DATETIME`,
		`ALTER TABLE bookings ADD COLUMN discount_applied INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE trips ADD COLUMN banner_image TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE trip_bookings ADD COLUMN price_paid REAL NOT NULL DEFAULT 0`,
	} {
		db.Exec(stmt) // ignore error — column already exists
	}
	return nil
}

// ── JSON helpers ──────────────────────────────────────────────────────────────

func marshal(v any) string {
	b, _ := json.Marshal(v)
	return string(b)
}

func parseStrings(s string) []string {
	var out []string
	_ = json.Unmarshal([]byte(s), &out)
	if out == nil {
		return []string{}
	}
	return out
}

func parsePortfolio(s string) []PortfolioImage {
	var out []PortfolioImage
	_ = json.Unmarshal([]byte(s), &out)
	if out == nil {
		return []PortfolioImage{}
	}
	return out
}

func boolInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

// ── Model queries ─────────────────────────────────────────────────────────────

const modelCols = `id, name, avatar, bio, location, base_city,
    styles, rate_per_day, rating, review_count, languages,
    available, top_model, years_experience, lookbook,
    max_photographers, current_bookings, portfolio`

type scanner interface {
	Scan(...any) error
}

func scanModel(s scanner) (*Model, error) {
	m := &Model{}
	var stylesJ, languagesJ, lookbookJ, portfolioJ string
	var available, topModel int
	err := s.Scan(
		&m.ID, &m.Name, &m.Avatar, &m.Bio, &m.Location, &m.BaseCity,
		&stylesJ, &m.RatePerDay, &m.Rating, &m.ReviewCount, &languagesJ,
		&available, &topModel, &m.YearsExperience, &lookbookJ,
		&m.MaxPhotographers, &m.CurrentBookings, &portfolioJ,
	)
	if err != nil {
		return nil, err
	}
	m.Available = available == 1
	m.TopModel = topModel == 1
	m.Styles = parseStrings(stylesJ)
	m.Languages = parseStrings(languagesJ)
	m.Lookbook = parseStrings(lookbookJ)
	m.Portfolio = parsePortfolio(portfolioJ)
	return m, nil
}

func dbListModels(db *sql.DB) ([]*Model, error) {
	rows, err := db.Query(`SELECT ` + modelCols + ` FROM models ORDER BY name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*Model
	for rows.Next() {
		m, err := scanModel(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	if out == nil {
		out = []*Model{}
	}
	return out, rows.Err()
}

func dbGetModel(db *sql.DB, id string) (*Model, error) {
	row := db.QueryRow(`SELECT `+modelCols+` FROM models WHERE id = ?`, id)
	m, err := scanModel(row)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return m, err
}

func dbCreateModel(db *sql.DB, m *Model) error {
	_, err := db.Exec(
		`INSERT INTO models VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		m.ID, m.Name, m.Avatar, m.Bio, m.Location, m.BaseCity,
		marshal(m.Styles), m.RatePerDay, m.Rating, m.ReviewCount,
		marshal(m.Languages), boolInt(m.Available), boolInt(m.TopModel),
		m.YearsExperience, marshal(m.Lookbook),
		m.MaxPhotographers, m.CurrentBookings, marshal(m.Portfolio),
	)
	return err
}

func dbUpdateModel(db *sql.DB, m *Model) error {
	_, err := db.Exec(`UPDATE models SET
        name=?, avatar=?, bio=?, location=?, base_city=?, styles=?,
        rate_per_day=?, rating=?, review_count=?, languages=?,
        available=?, top_model=?, years_experience=?, lookbook=?,
        max_photographers=?, portfolio=?
        WHERE id=?`,
		m.Name, m.Avatar, m.Bio, m.Location, m.BaseCity, marshal(m.Styles),
		m.RatePerDay, m.Rating, m.ReviewCount, marshal(m.Languages),
		boolInt(m.Available), boolInt(m.TopModel), m.YearsExperience, marshal(m.Lookbook),
		m.MaxPhotographers, marshal(m.Portfolio), m.ID,
	)
	return err
}

func dbDeleteModel(db *sql.DB, id string) error {
	_, err := db.Exec(`DELETE FROM models WHERE id = ?`, id)
	return err
}

func dbUpdateSlots(db *sql.DB, id string, max int) (*Model, error) {
	_, err := db.Exec(`UPDATE models SET max_photographers = ? WHERE id = ?`, max, id)
	if err != nil {
		return nil, err
	}
	return dbGetModel(db, id)
}

// ── Booking queries ───────────────────────────────────────────────────────────

const bookingCols = `id, model_id, contact_name, contact_email, contact_phone,
    start_date, end_date, destination, num_photographers,
    special_requests, status, discount_applied, created_at`

func scanBooking(s scanner) (*Booking, error) {
	b := &Booking{}
	err := s.Scan(
		&b.ID, &b.ModelID, &b.ContactName, &b.ContactEmail, &b.ContactPhone,
		&b.StartDate, &b.EndDate, &b.Destination, &b.NumPhotographers,
		&b.SpecialRequests, &b.Status, &b.DiscountApplied, &b.CreatedAt,
	)
	return b, err
}

func dbListBookings(db *sql.DB, modelID string) ([]*Booking, error) {
	q := `SELECT ` + bookingCols + ` FROM bookings`
	var args []any
	if modelID != "" {
		q += ` WHERE model_id = ?`
		args = append(args, modelID)
	}
	q += ` ORDER BY created_at DESC`

	rows, err := db.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*Booking
	for rows.Next() {
		b, err := scanBooking(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	if out == nil {
		out = []*Booking{}
	}
	return out, rows.Err()
}

func dbGetBooking(db *sql.DB, id string) (*Booking, error) {
	row := db.QueryRow(`SELECT `+bookingCols+` FROM bookings WHERE id = ?`, id)
	b, err := scanBooking(row)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return b, err
}

func dbCreateBooking(db *sql.DB, b *Booking) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback() //nolint:errcheck

	_, err = tx.Exec(
		`INSERT INTO bookings
            (id,model_id,contact_name,contact_email,contact_phone,
             start_date,end_date,destination,num_photographers,special_requests,status,discount_applied)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
		b.ID, b.ModelID, b.ContactName, b.ContactEmail, b.ContactPhone,
		b.StartDate, b.EndDate, b.Destination, b.NumPhotographers,
		b.SpecialRequests, b.Status, b.DiscountApplied,
	)
	if err != nil {
		return err
	}

	_, err = tx.Exec(
		`UPDATE models SET current_bookings = current_bookings + 1 WHERE id = ?`,
		b.ModelID,
	)
	if err != nil {
		return err
	}
	return tx.Commit()
}

// ── Trip Price Overrides ──────────────────────────────────────────────────────

type TripPriceOverride struct {
	ID           string    `json:"id"`
	TripID       string    `json:"tripId"`
	UserID       string    `json:"userId"`
	UserEmail    string    `json:"userEmail"`
	SpecialPrice float64   `json:"specialPrice"`
	Note         string    `json:"note"`
	CreatedBy    string    `json:"createdBy"`
	CreatedAt    time.Time `json:"createdAt"`
}

func dbGetPriceOverride(db *sql.DB, tripID, userID string) (*TripPriceOverride, error) {
	row := db.QueryRow(
		`SELECT id, trip_id, user_id, user_email, special_price, note, created_by, created_at
		 FROM trip_price_overrides WHERE trip_id = ? AND user_id = ?`,
		tripID, userID,
	)
	o := &TripPriceOverride{}
	err := row.Scan(&o.ID, &o.TripID, &o.UserID, &o.UserEmail, &o.SpecialPrice, &o.Note, &o.CreatedBy, &o.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return o, err
}

func dbListPriceOverrides(db *sql.DB, tripID string) ([]*TripPriceOverride, error) {
	rows, err := db.Query(
		`SELECT id, trip_id, user_id, user_email, special_price, note, created_by, created_at
		 FROM trip_price_overrides WHERE trip_id = ? ORDER BY created_at DESC`,
		tripID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*TripPriceOverride
	for rows.Next() {
		o := &TripPriceOverride{}
		if err := rows.Scan(&o.ID, &o.TripID, &o.UserID, &o.UserEmail, &o.SpecialPrice, &o.Note, &o.CreatedBy, &o.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, o)
	}
	if out == nil {
		out = []*TripPriceOverride{}
	}
	return out, rows.Err()
}

func dbUpsertPriceOverride(db *sql.DB, o *TripPriceOverride) error {
	_, err := db.Exec(
		`INSERT INTO trip_price_overrides (id, trip_id, user_id, user_email, special_price, note, created_by)
		 VALUES (?,?,?,?,?,?,?)
		 ON CONFLICT(trip_id, user_id) DO UPDATE SET
		   special_price = excluded.special_price,
		   note = excluded.note,
		   user_email = excluded.user_email`,
		o.ID, o.TripID, o.UserID, o.UserEmail, o.SpecialPrice, o.Note, o.CreatedBy,
	)
	return err
}

func dbDeletePriceOverride(db *sql.DB, tripID, userID string) error {
	_, err := db.Exec(
		`DELETE FROM trip_price_overrides WHERE trip_id = ? AND user_id = ?`,
		tripID, userID,
	)
	return err
}
func dbUpdateBooking(db *sql.DB, b *Booking) error {
	_, err := db.Exec(`UPDATE bookings SET
        contact_name=?, contact_email=?, contact_phone=?,
        start_date=?, end_date=?, destination=?,
        num_photographers=?, special_requests=?, status=?
        WHERE id=?`,
		b.ContactName, b.ContactEmail, b.ContactPhone,
		b.StartDate, b.EndDate, b.Destination,
		b.NumPhotographers, b.SpecialRequests, b.Status, b.ID,
	)
	return err
}

func dbDeleteBooking(db *sql.DB, id string) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback() //nolint:errcheck

	var modelID string
	err = tx.QueryRow(`SELECT model_id FROM bookings WHERE id = ?`, id).Scan(&modelID)
	if err == sql.ErrNoRows {
		return tx.Commit()
	}
	if err != nil {
		return err
	}

	if _, err = tx.Exec(`DELETE FROM bookings WHERE id = ?`, id); err != nil {
		return err
	}
	if _, err = tx.Exec(
		`UPDATE models SET current_bookings = MAX(0, current_bookings - 1) WHERE id = ?`,
		modelID,
	); err != nil {
		return err
	}
	return tx.Commit()
}

// ── Users ─────────────────────────────────────────────────────────────────────

func dbCreateUser(db *sql.DB, email, passwordHash, firstName, lastName, mobile string, role Role) (*User, error) {
	id := genID()
	_, err := db.Exec(
		`INSERT INTO users (id, email, password_hash, role, first_name, last_name, mobile) VALUES (?, ?, ?, ?, ?, ?, ?)`,
		id, email, passwordHash, role, firstName, lastName, mobile,
	)
	if err != nil {
		return nil, err
	}
	return dbGetUserByID(db, id)
}

func dbGetUserByEmail(db *sql.DB, email string) (*User, error) {
	u := &User{}
	err := db.QueryRow(
		`SELECT id, email, password_hash, role, loyalty_count, discount_available, first_name, last_name, mobile, created_at FROM users WHERE email = ?`, email,
	).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.LoyaltyCount, &u.DiscountAvailable, &u.FirstName, &u.LastName, &u.Mobile, &u.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return u, err
}

func dbGetUserByID(db *sql.DB, id string) (*User, error) {
	u := &User{}
	err := db.QueryRow(
		`SELECT id, email, password_hash, role, loyalty_count, discount_available, first_name, last_name, mobile, created_at FROM users WHERE id = ?`, id,
	).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.LoyaltyCount, &u.DiscountAvailable, &u.FirstName, &u.LastName, &u.Mobile, &u.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return u, err
}

func dbListUsers(db *sql.DB) ([]*User, error) {
	rows, err := db.Query(`SELECT id, email, password_hash, role, loyalty_count, discount_available, first_name, last_name, mobile, created_at FROM users ORDER BY created_at`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var users []*User
	for rows.Next() {
		u := &User{}
		if err := rows.Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.LoyaltyCount, &u.DiscountAvailable, &u.FirstName, &u.LastName, &u.Mobile, &u.CreatedAt); err != nil {
			return nil, err
		}
		users = append(users, u)
	}
	if users == nil {
		users = []*User{}
	}
	return users, rows.Err()
}

func dbSearchUsers(db *sql.DB, q string, limit int) ([]*User, error) {
	pattern := "%" + q + "%"
	rows, err := db.Query(
		`SELECT id, email, password_hash, role, loyalty_count, discount_available, first_name, last_name, mobile, created_at
		 FROM users WHERE email LIKE ? ORDER BY email LIMIT ?`,
		pattern, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var users []*User
	for rows.Next() {
		u := &User{}
		if err := rows.Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.LoyaltyCount, &u.DiscountAvailable, &u.FirstName, &u.LastName, &u.Mobile, &u.CreatedAt); err != nil {
			return nil, err
		}
		users = append(users, u)
	}
	if users == nil {
		users = []*User{}
	}
	return users, rows.Err()
}

func dbUpdateUserRole(db *sql.DB, id string, role Role) (*User, error) {
	_, err := db.Exec(`UPDATE users SET role = ? WHERE id = ?`, role, id)
	if err != nil {
		return nil, err
	}
	return dbGetUserByID(db, id)
}

func dbDeleteUser(db *sql.DB, id string) error {
	_, err := db.Exec(`DELETE FROM users WHERE id = ?`, id)
	return err
}

func dbCountUsers(db *sql.DB) (int, error) {
	var count int
	err := db.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&count)
	return count, err
}

// dbIncrementLoyalty adds 1 to loyalty_count and sets discount_available=1 every 10 bookings.
// Returns the updated user.
func dbIncrementLoyalty(db *sql.DB, userID string) (*User, error) {
	_, err := db.Exec(
		`UPDATE users SET loyalty_count = loyalty_count + 1,
		 discount_available = CASE WHEN (loyalty_count + 1) % 10 = 0 THEN 1 ELSE discount_available END
		 WHERE id = ?`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	return dbGetUserByID(db, userID)
}

// dbUseDiscount marks the discount as used.
func dbUseDiscount(db *sql.DB, userID string) error {
	_, err := db.Exec(`UPDATE users SET discount_available = 0 WHERE id = ?`, userID)
	return err
}

func dbSetOTP(db *sql.DB, userID, hashedOTP, otpRef string, expiresAt time.Time) error {
	_, err := db.Exec(
		`UPDATE users SET otp_code = ?, otp_ref = ?, otp_expires_at = ? WHERE id = ?`,
		hashedOTP, otpRef, expiresAt, userID,
	)
	return err
}

func dbGetOTPData(db *sql.DB, userID string) (code, ref string, expiresAt *time.Time, err error) {
	var rawExpiry sql.NullTime
	err = db.QueryRow(
		`SELECT otp_code, otp_ref, otp_expires_at FROM users WHERE id = ?`, userID,
	).Scan(&code, &ref, &rawExpiry)
	if rawExpiry.Valid {
		t := rawExpiry.Time
		expiresAt = &t
	}
	return
}

func dbClearOTP(db *sql.DB, userID string) error {
	_, err := db.Exec(`UPDATE users SET otp_code = '', otp_ref = '', otp_expires_at = NULL WHERE id = ?`, userID)
	return err
}

// ── Photo Sessions ────────────────────────────────────────────────────────────

const tripCols = `id, title, description, banner_image, start_date, end_date, location,
    price_per_photographer, max_photographers, current_bookings, status, model_ids, created_by, created_at`

func scanSession(s scanner) (*Trip, error) {
	ps := &Trip{}
	var modelIDsJ string
	err := s.Scan(
		&ps.ID, &ps.Title, &ps.Description, &ps.BannerImage, &ps.StartDate, &ps.EndDate, &ps.Location,
		&ps.PricePerPhotographer, &ps.MaxPhotographers, &ps.CurrentBookings,
		&ps.Status, &modelIDsJ, &ps.CreatedBy, &ps.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	ps.ModelIDs = parseStrings(modelIDsJ)
	return ps, nil
}

func dbListTrips(db *sql.DB) ([]*Trip, error) {
	rows, err := db.Query(`SELECT ` + tripCols + ` FROM trips ORDER BY start_date DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*Trip
	for rows.Next() {
		ps, err := scanSession(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, ps)
	}
	if out == nil {
		out = []*Trip{}
	}
	return out, rows.Err()
}

func dbGetTrip(db *sql.DB, id string) (*Trip, error) {
	row := db.QueryRow(`SELECT `+tripCols+` FROM trips WHERE id = ?`, id)
	ps, err := scanSession(row)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	return ps, err
}

func dbCreateSession(db *sql.DB, ps *Trip) error {
	_, err := db.Exec(
		`INSERT INTO trips (id, title, description, banner_image, start_date, end_date, location,
		 price_per_photographer, max_photographers, status, model_ids, created_by)
		 VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
		ps.ID, ps.Title, ps.Description, ps.BannerImage, ps.StartDate, ps.EndDate, ps.Location,
		ps.PricePerPhotographer, ps.MaxPhotographers, ps.Status,
		marshal(ps.ModelIDs), ps.CreatedBy,
	)
	return err
}

func dbUpdateTrip(db *sql.DB, ps *Trip) error {
	_, err := db.Exec(
		`UPDATE trips SET title=?, description=?, banner_image=?, start_date=?, end_date=?, location=?,
		 price_per_photographer=?, max_photographers=?, status=?, model_ids=?
		 WHERE id=?`,
		ps.Title, ps.Description, ps.BannerImage, ps.StartDate, ps.EndDate, ps.Location,
		ps.PricePerPhotographer, ps.MaxPhotographers, ps.Status,
		marshal(ps.ModelIDs), ps.ID,
	)
	return err
}

func dbDeleteTrip(db *sql.DB, id string) error {
	_, err := db.Exec(`DELETE FROM trips WHERE id = ?`, id)
	return err
}

// ── Session Bookings ──────────────────────────────────────────────────────────

const tripBookingCols = `id, trip_id, user_id, contact_name, contact_email, contact_phone,
    num_photographers, special_requests, status, price_paid, created_at`

func scanTripBooking(s scanner) (*TripBooking, error) {
	sb := &TripBooking{}
	err := s.Scan(
		&sb.ID, &sb.TripID, &sb.UserID, &sb.ContactName, &sb.ContactEmail, &sb.ContactPhone,
		&sb.NumPhotographers, &sb.SpecialRequests, &sb.Status, &sb.PricePaid, &sb.CreatedAt,
	)
	return sb, err
}

func dbListTripBookings(db *sql.DB, sessionID string) ([]*TripBooking, error) {
	q := `SELECT ` + tripBookingCols + ` FROM trip_bookings`
	var args []any
	if sessionID != "" {
		q += ` WHERE trip_id = ?`
		args = append(args, sessionID)
	}
	q += ` ORDER BY created_at DESC`
	rows, err := db.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*TripBooking
	for rows.Next() {
		sb, err := scanTripBooking(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, sb)
	}
	if out == nil {
		out = []*TripBooking{}
	}
	return out, rows.Err()
}

func dbListMyTripBookings(db *sql.DB, userID string) ([]*TripBooking, error) {
	rows, err := db.Query(
		`SELECT `+tripBookingCols+` FROM trip_bookings WHERE user_id = ? ORDER BY created_at DESC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*TripBooking
	for rows.Next() {
		sb, err := scanTripBooking(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, sb)
	}
	if out == nil {
		out = []*TripBooking{}
	}
	return out, rows.Err()
}

func dbUpdateTripBookingStatus(db *sql.DB, bookingID, status string) error {
	res, err := db.Exec(`UPDATE trip_bookings SET status = ? WHERE id = ?`, status, bookingID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return fmt.Errorf("booking not found")
	}
	return nil
}

func dbCreateTripBooking(db *sql.DB, sb *TripBooking) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback() //nolint:errcheck

	var maxP, currentB int
	err = tx.QueryRow(
		`SELECT max_photographers, current_bookings FROM trips WHERE id = ?`, sb.TripID,
	).Scan(&maxP, &currentB)
	if err != nil {
		return err
	}
	if currentB+sb.NumPhotographers > maxP {
		return fmt.Errorf("not enough slots available")
	}

	_, err = tx.Exec(
		`INSERT INTO trip_bookings (id, trip_id, user_id, contact_name, contact_email, contact_phone,
		 num_photographers, special_requests, status, price_paid) VALUES (?,?,?,?,?,?,?,?,?,?)`,
		sb.ID, sb.TripID, sb.UserID, sb.ContactName, sb.ContactEmail, sb.ContactPhone,
		sb.NumPhotographers, sb.SpecialRequests, sb.Status, sb.PricePaid,
	)
	if err != nil {
		return err
	}

	_, err = tx.Exec(
		`UPDATE trips SET current_bookings = current_bookings + ? WHERE id = ?`,
		sb.NumPhotographers, sb.TripID,
	)
	if err != nil {
		return err
	}
	return tx.Commit()
}
