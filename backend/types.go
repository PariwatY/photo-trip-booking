package main

import "time"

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
	CreatedAt        time.Time `json:"createdAt"`
}

type updateSlotsRequest struct {
	MaxPhotographers int `json:"maxPhotographers"`
}

type errResponse struct {
	Error string `json:"error"`
}
