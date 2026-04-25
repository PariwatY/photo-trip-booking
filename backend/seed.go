package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"
)

func seedIfEmpty(db *sql.DB) error {
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM models`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	log.Println("Seeding database with initial model data…")
	for _, m := range initialModels {
		if err := dbCreateModel(db, m); err != nil {
			return err
		}
	}
	log.Printf("Seeded %d models.", len(initialModels))
	return nil
}

var initialModels = []*Model{
	{
		ID: "alisa-c", Name: "Alisa Chen",
		Avatar:   "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=500&auto=format&fit=crop&q=80",
		Bio:      "Versatile fashion model known for effortless elegance and vibrant travel portraits across Southeast Asia.",
		Location: "Bangkok, Thailand", BaseCity: "Bangkok",
		Styles: []string{"Fashion", "Portrait", "Travel"}, RatePerDay: 280,
		Rating: 4.98, ReviewCount: 193, Languages: []string{"Thai", "English"},
		Available: true, TopModel: true, YearsExperience: 6,
		Lookbook: []string{"Casual Chic", "Bohemian", "High Fashion", "Street Style"},
		MaxPhotographers: 2, CurrentBookings: 1,
		Portfolio: []PortfolioImage{
			{ID: "alisa-1", URL: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&auto=format&fit=crop&q=80", Caption: "Golden-hour fashion editorial", Location: "Bangkok"},
			{ID: "alisa-2", URL: "https://images.unsplash.com/photo-1488716820095-cbe80883c496?w=1200&auto=format&fit=crop&q=80", Caption: "Candid travel portrait at dawn", Location: "Chiang Mai"},
			{ID: "alisa-3", URL: "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=1200&auto=format&fit=crop&q=80", Caption: "Soft-light close-up portrait", Location: "Bangkok"},
		},
	},
	{
		ID: "bella-s", Name: "Bella Santos",
		Avatar:   "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=500&auto=format&fit=crop&q=80",
		Bio:      "Tropical lifestyle model specialising in beach and resort photography with a natural, free-spirited aesthetic.",
		Location: "Bali, Indonesia", BaseCity: "Seminyak",
		Styles: []string{"Swimwear", "Lifestyle", "Travel"}, RatePerDay: 350,
		Rating: 4.96, ReviewCount: 158, Languages: []string{"English", "Bahasa Indonesia"},
		Available: true, TopModel: true, YearsExperience: 8,
		Lookbook: []string{"Resort Wear", "Boho Beach", "Tropical Luxury", "Minimal White"},
		MaxPhotographers: 3, CurrentBookings: 2,
		Portfolio: []PortfolioImage{
			{ID: "bella-1", URL: "https://images.unsplash.com/photo-1476610182048-b716b8518aae?w=1200&auto=format&fit=crop&q=80", Caption: "Barefoot on white sand", Location: "Nusa Dua"},
			{ID: "bella-2", URL: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80", Caption: "Sunset swim at Seminyak", Location: "Seminyak"},
			{ID: "bella-3", URL: "https://images.unsplash.com/photo-1506781961370-37a89d6b3095?w=1200&auto=format&fit=crop&q=80", Caption: "Rice-field lifestyle session", Location: "Ubud"},
		},
	},
	{
		ID: "mia-n", Name: "Mia Nakamura",
		Avatar:   "https://images.unsplash.com/photo-1546961329-78bef0414d7c?w=500&auto=format&fit=crop&q=80",
		Bio:      "Editorial model with a bold, artistic approach perfect for street fashion and avant-garde creative projects.",
		Location: "Tokyo, Japan", BaseCity: "Tokyo",
		Styles: []string{"Editorial", "Street", "Fashion"}, RatePerDay: 320,
		Rating: 4.94, ReviewCount: 112, Languages: []string{"Japanese", "English"},
		Available: true, TopModel: false, YearsExperience: 5,
		Lookbook: []string{"Harajuku Pop", "Monochrome Edge", "Kawaii Cute", "Dark Chic"},
		MaxPhotographers: 2, CurrentBookings: 0,
		Portfolio: []PortfolioImage{
			{ID: "mia-1", URL: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&auto=format&fit=crop&q=80", Caption: "Neon reflections at midnight", Location: "Shinjuku"},
			{ID: "mia-2", URL: "https://images.unsplash.com/photo-1526481280695-3c4691fcb7ff?w=1200&auto=format&fit=crop&q=80", Caption: "Street style in Harajuku", Location: "Harajuku"},
			{ID: "mia-3", URL: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&auto=format&fit=crop&q=80", Caption: "Urban architecture series", Location: "Ginza"},
		},
	},
	{
		ID: "sofia-m", Name: "Sofia Martinez",
		Avatar:   "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80",
		Bio:      "European fashion model blending classic Mediterranean elegance with contemporary editorial storytelling.",
		Location: "Barcelona, Spain", BaseCity: "Barcelona",
		Styles: []string{"Fashion", "Portrait", "Artistic"}, RatePerDay: 420,
		Rating: 4.99, ReviewCount: 231, Languages: []string{"Spanish", "English", "French"},
		Available: true, TopModel: true, YearsExperience: 10,
		Lookbook: []string{"Mediterranean Luxe", "High Couture", "Golden Summer", "Classic Portrait"},
		MaxPhotographers: 4, CurrentBookings: 3,
		Portfolio: []PortfolioImage{
			{ID: "sofia-1", URL: "https://images.unsplash.com/photo-1518544866330-4e7cb3eeb8bf?w=1200&auto=format&fit=crop&q=80", Caption: "Poolside fashion story", Location: "Ibiza"},
			{ID: "sofia-2", URL: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=1200&auto=format&fit=crop&q=80", Caption: "Cliffside portrait at dusk", Location: "Costa Brava"},
			{ID: "sofia-3", URL: "https://images.unsplash.com/photo-1502791451862-7bd8c1df43a7?w=1200&auto=format&fit=crop&q=80", Caption: "Old-quarter editorial look", Location: "Barcelona"},
		},
	},
	{
		ID: "yuna-p", Name: "Yuna Park",
		Avatar:   "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=500&auto=format&fit=crop&q=80",
		Bio:      "K-fashion influencer and model delivering trendy, vibrant looks with a playful modern energy.",
		Location: "Seoul, South Korea", BaseCity: "Seoul",
		Styles: []string{"Fashion", "Lifestyle", "Casual"}, RatePerDay: 310,
		Rating: 4.92, ReviewCount: 144, Languages: []string{"Korean", "English"},
		Available: true, TopModel: false, YearsExperience: 4,
		Lookbook: []string{"K-Fashion", "Soft Girl", "City Casual", "Pop Editorial"},
		MaxPhotographers: 2, CurrentBookings: 2,
		Portfolio: []PortfolioImage{
			{ID: "yuna-1", URL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=1200&auto=format&fit=crop&q=80", Caption: "Cherry blossom portrait", Location: "Yeouido"},
			{ID: "yuna-2", URL: "https://images.unsplash.com/photo-1504703395950-b89145a5425b?w=1200&auto=format&fit=crop&q=80", Caption: "Streetwear editorial in Hongdae", Location: "Hongdae"},
			{ID: "yuna-3", URL: "https://images.unsplash.com/photo-1491156855053-9cdff72c7f85?w=1200&auto=format&fit=crop&q=80", Caption: "Night cityscape fashion", Location: "Gangnam"},
		},
	},
	{
		ID: "emma-w", Name: "Emma Williams",
		Avatar:   "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&auto=format&fit=crop&q=80",
		Bio:      "Beach and fitness model based in Phuket, bringing sun-kissed energy to luxury resort and travel campaigns.",
		Location: "Phuket, Thailand", BaseCity: "Phuket",
		Styles: []string{"Swimwear", "Fitness", "Travel"}, RatePerDay: 380,
		Rating: 4.97, ReviewCount: 176, Languages: []string{"English", "Thai"},
		Available: true, TopModel: true, YearsExperience: 7,
		Lookbook: []string{"Beach Luxe", "Resort Casual", "Active Wear", "Sunset Editorial"},
		MaxPhotographers: 3, CurrentBookings: 1,
		Portfolio: []PortfolioImage{
			{ID: "emma-1", URL: "https://images.unsplash.com/photo-1516726817505-f5ed825624d8?w=1200&auto=format&fit=crop&q=80", Caption: "Turquoise waters beach session", Location: "Phi Phi"},
			{ID: "emma-2", URL: "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=1200&auto=format&fit=crop&q=80", Caption: "Golden hour on the cliff", Location: "Karon"},
			{ID: "emma-3", URL: "https://images.unsplash.com/photo-1489515217757-5fd1be406fef?w=1200&auto=format&fit=crop&q=80", Caption: "Resort lifestyle look", Location: "Patong"},
		},
	},
}

func seedSuperAdmin(db *sql.DB) error {
count, err := dbCountUsers(db)
if err != nil {
return err
}
if count > 0 {
return nil
}

// Require explicit env vars so no predictable credentials ever land in production.
adminEmail := os.Getenv("SEED_ADMIN_EMAIL")
adminPassword := os.Getenv("SEED_ADMIN_PASSWORD")
if adminEmail == "" || adminPassword == "" {
	if os.Getenv("APP_ENV") == "production" {
		return fmt.Errorf("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set to seed the first SUPER_ADMIN in production")
	}
	log.Println("WARNING: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set — using insecure defaults (development only)")
	adminEmail = "admin@girltrip.com"
	adminPassword = "admin1234"
}
if len(adminPassword) < 12 {
	if os.Getenv("APP_ENV") == "production" {
		return fmt.Errorf("SEED_ADMIN_PASSWORD must be at least 12 characters in production")
	}
	log.Println("WARNING: SEED_ADMIN_PASSWORD is shorter than 12 characters (development only)")
}

log.Println("Seeding default SUPER_ADMIN user…")
hash, err := hashPassword(adminPassword)
if err != nil {
return err
}
_, err = dbCreateUser(db, adminEmail, hash, "", "", "", RoleSuperAdmin)
if err != nil {
return err
}
log.Printf("Default SUPER_ADMIN created: %s", adminEmail)
return nil
}
