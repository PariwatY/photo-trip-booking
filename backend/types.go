package main

import "time"

// ── User / Auth ───────────────────────────────────────────────────────────────

type Role string

const (
	RoleSuperAdmin  Role = "SUPER_ADMIN"
	RoleAdmin       Role = "ADMIN"
	RoleNormalUser  Role = "NORMAL_USER"
)

type User struct {
	ID                string    `json:"id"`
	Email             string    `json:"email"`
	PasswordHash      string    `json:"-"`
	Role              Role      `json:"role"`
	LoyaltyCount      int       `json:"loyaltyCount"`
	DiscountAvailable bool      `json:"discountAvailable"`
	FirstName         string    `json:"firstName"`
	LastName          string    `json:"lastName"`
	Mobile            string    `json:"mobile"`
	CreatedAt         time.Time `json:"createdAt"`
}

type registerRequest struct {
	Email     string `json:"email"`
	Password  string `json:"password"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	Mobile    string `json:"mobile"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type loginStepOneResponse struct {
	OTPRequired  bool   `json:"otpRequired"`
	PendingToken string `json:"pendingToken"`
	OTPRef       string `json:"otpRef"`
	Message      string `json:"message"`
}

type verifyOTPRequest struct {
	PendingToken string `json:"pendingToken"`
	OTP          string `json:"otp"`
}

type updateRoleRequest struct {
	Role Role `json:"role"`
}

type adminCreateUserRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     Role   `json:"role"`
}

// ── Photo Sessions ────────────────────────────────────────────────────────────

type Trip struct {
	ID                   string    `json:"id"`
	Title                string    `json:"title"`
	Description          string    `json:"description"`
	BannerImage          string    `json:"bannerImage"`
	StartDate            string    `json:"startDate"`
	EndDate              string    `json:"endDate"`
	Location             string    `json:"location"`
	PricePerPhotographer float64   `json:"pricePerPhotographer"`
	MaxPhotographers     int       `json:"maxPhotographers"`
	CurrentBookings      int       `json:"currentBookings"`
	Status               string    `json:"status"`
	ModelIDs             []string  `json:"modelIds"`
	Models               []*Model  `json:"models,omitempty"`
	CreatedBy            string    `json:"createdBy"`
	CreatedAt            time.Time `json:"createdAt"`
}

type TripBooking struct {
	ID               string    `json:"id"`
	TripID        string    `json:"tripId"`
	UserID           string    `json:"userId"`
	ContactName      string    `json:"contactName"`
	ContactEmail     string    `json:"contactEmail"`
	ContactPhone     string    `json:"contactPhone"`
	NumPhotographers int       `json:"numPhotographers"`
	SpecialRequests  string    `json:"specialRequests"`
	Status           string    `json:"status"`
	PricePaid        float64   `json:"pricePaid"`
	CreatedAt        time.Time `json:"createdAt"`
}

type priceOverrideRequest struct {
	UserEmail    string  `json:"userEmail"`
	SpecialPrice float64 `json:"specialPrice"`
	Note         string  `json:"note"`
}

type createTripRequest struct {
	Title                string   `json:"title"`
	Description          string   `json:"description"`
	BannerImage          string   `json:"bannerImage"`
	StartDate            string   `json:"startDate"`
	EndDate              string   `json:"endDate"`
	Location             string   `json:"location"`
	PricePerPhotographer float64  `json:"pricePerPhotographer"`
	MaxPhotographers     int      `json:"maxPhotographers"`
	ModelIDs             []string `json:"modelIds"`
}

type bookTripRequest struct {
	ContactName      string `json:"contactName"`
	ContactEmail     string `json:"contactEmail"`
	ContactPhone     string `json:"contactPhone"`
	NumPhotographers int    `json:"numPhotographers"`
	SpecialRequests  string `json:"specialRequests"`
}

// Claims embedded in JWT
type jwtClaims struct {
	UserID string `json:"userId"`
	Email  string `json:"email"`
	Role   Role   `json:"role"`
}

// Model represents a female model available for photo-trip sessions.
type Model struct {
	ID               string           `json:"id"`
	Name             string           `json:"name"`
	Avatar           string           `json:"avatar"`
	Bio              string           `json:"bio"`
	Location         string           `json:"location"`
	BaseCity         string           `json:"baseCity"`
	Styles           []string         `json:"styles"`
	RatePerDay       float64          `json:"ratePerDay"`
	Rating           float64          `json:"rating"`
	ReviewCount      int              `json:"reviewCount"`
	Languages        []string         `json:"languages"`
	Available        bool             `json:"available"`
	TopModel         bool             `json:"topModel"`
	YearsExperience  int              `json:"yearsExperience"`
	Lookbook         []string         `json:"lookbook"`
	MaxPhotographers int              `json:"maxPhotographers"`
	CurrentBookings  int              `json:"currentBookings"`
	Portfolio        []PortfolioImage `json:"portfolio"`
}

// PortfolioImage is a single photo in a model's portfolio.
type PortfolioImage struct {
	ID       string `json:"id"`
	URL      string `json:"url"`
	Caption  string `json:"caption"`
	Location string `json:"location"`
}

// Booking is a photographer's session booking with a model.
type Booking struct {
	ID               string    `json:"id"`
	ModelID          string    `json:"modelId"`
	ContactName      string    `json:"contactName"`
	ContactEmail     string    `json:"contactEmail"`
	ContactPhone     string    `json:"contactPhone"`
	StartDate        string    `json:"startDate"`
	EndDate          string    `json:"endDate"`
	Destination      string    `json:"destination"`
	NumPhotographers int       `json:"numPhotographers"`
	SpecialRequests  string    `json:"specialRequests"`
	Status           string    `json:"status"`
	DiscountApplied  bool      `json:"discountApplied"`
	UseDiscount      bool      `json:"useDiscount"` // request-only, not stored
	CreatedAt        time.Time `json:"createdAt"`
}

type loyaltyResponse struct {
	LoyaltyCount      int  `json:"loyaltyCount"`
	DiscountAvailable bool `json:"discountAvailable"`
	NextMilestone     int  `json:"nextMilestone"`
	Progress          int  `json:"progress"`
}

type updateSlotsRequest struct {
	MaxPhotographers int `json:"maxPhotographers"`
}

type errResponse struct {
	Error string `json:"error"`
}
