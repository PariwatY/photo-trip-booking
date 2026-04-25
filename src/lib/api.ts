const API_URL = process.env.API_URL ?? "http://localhost:8080";

export interface Model {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  location: string;
  baseCity: string;
  styles: string[];
  ratePerDay: number;
  rating: number;
  reviewCount: number;
  languages: string[];
  available: boolean;
  topModel: boolean;
  yearsExperience: number;
  lookbook: string[];
  maxPhotographers: number;
  currentBookings: number;
  portfolio: PortfolioImage[];
}

export interface PortfolioImage {
  id: string;
  url: string;
  caption: string;
  location: string;
}

export interface Booking {
  id: string;
  modelId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  startDate: string;
  endDate: string;
  destination: string;
  numPhotographers: number;
  specialRequests: string;
  status: string;
  discountApplied: boolean;
  createdAt: string;
}

// ── Models ────────────────────────────────────────────────────────────────────

export async function getModels(): Promise<Model[]> {
  try {
    const res = await fetch(`${API_URL}/api/models`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getModel(id: string): Promise<Model | null> {
  try {
    const res = await fetch(`${API_URL}/api/models/${id}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function createModel(data: Omit<Model, "id" | "currentBookings">): Promise<Model> {
  const res = await fetch(`${API_URL}/api/models`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create model");
  return res.json();
}

export async function updateModel(id: string, data: Partial<Model>): Promise<Model> {
  const res = await fetch(`${API_URL}/api/models/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update model");
  return res.json();
}

export async function deleteModel(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/models/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete model");
}

export async function updateModelSlots(id: string, maxPhotographers: number): Promise<Model> {
  const res = await fetch(`${API_URL}/api/models/${id}/slots`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ maxPhotographers }),
  });
  if (!res.ok) throw new Error("Failed to update slots");
  return res.json();
}

// ── Bookings ──────────────────────────────────────────────────────────────────

export async function getBookings(modelId?: string, token?: string): Promise<Booking[]> {
  const url = modelId
    ? `${API_URL}/api/bookings?modelId=${modelId}`
    : `${API_URL}/api/bookings`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getBooking(id: string, token?: string): Promise<Booking | null> {
  try {
    const res = await fetch(`${API_URL}/api/bookings/${id}`, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function createBooking(
  data: Omit<Booking, "id" | "status" | "createdAt">
): Promise<Booking> {
  const res = await fetch(`${API_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error ?? "Failed to create booking");
  }
  return res.json();
}

export async function updateBooking(id: string, data: Partial<Booking>): Promise<Booking> {
  const res = await fetch(`${API_URL}/api/bookings/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update booking");
  return res.json();
}

export async function deleteBooking(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/bookings/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete booking");
}

// ── Loyalty ───────────────────────────────────────────────────────────────────

export interface LoyaltyStatus {
  loyaltyCount: number;
  discountAvailable: boolean;
  nextMilestone: number;
  progress: number;
}

export async function getLoyalty(token: string): Promise<LoyaltyStatus | null> {
  const res = await fetch(`${API_URL}/api/auth/loyalty`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

// ── Photo Sessions ────────────────────────────────────────────────────────────

export interface Trip {
  id: string;
  title: string;
  description: string;
  bannerImage: string;
  startDate: string;
  endDate: string;
  location: string;
  pricePerPhotographer: number;
  maxPhotographers: number;
  currentBookings: number;
  status: "open" | "closed" | "cancelled";
  modelIds: string[];
  models?: Model[];
  createdBy: string;
  createdAt: string;
}

export interface TripBooking {
  id: string;
  tripId: string;
  userId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  numPhotographers: number;
  specialRequests: string;
  status: string;
  pricePaid: number;
  createdAt: string;
}

export interface TripPriceOverride {
  id: string;
  tripId: string;
  userId: string;
  userEmail: string;
  specialPrice: number;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface MyPrice {
  regularPrice: number;
  effectivePrice: number;
  hasSpecialPrice: boolean;
  note: string;
}

export async function getTrips(): Promise<Trip[]> {
  try {
    const res = await fetch(`${API_URL}/api/trips`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getTripById(id: string): Promise<Trip | null> {
  try {
    const res = await fetch(`${API_URL}/api/trips/${id}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function createTripAPI(
  data: Omit<Trip, "id" | "currentBookings" | "createdBy" | "createdAt" | "models">,
  token: string,
): Promise<Trip> {
  const res = await fetch(`${API_URL}/api/trips`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed" }));
    throw new Error(err.error ?? "Failed to create session");
  }
  return res.json();
}

export async function updateTripAPI(
  id: string,
  data: Partial<Trip>,
  token: string,
): Promise<Trip> {
  const res = await fetch(`${API_URL}/api/trips/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update session");
  return res.json();
}

export async function deleteTripAPI(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/trips/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete session");
}

export async function getTripBookings(tripId: string, token: string): Promise<TripBooking[]> {
  try {
    const res = await fetch(`${API_URL}/api/trips/${tripId}/bookings`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export interface MyTripBooking extends TripBooking {
  trip?: Trip;
}

export async function getMyTripBookings(token: string): Promise<MyTripBooking[]> {
  try {
    const res = await fetch(`${API_URL}/api/trips/bookings/mine`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getMyTripPrice(tripId: string, token: string): Promise<MyPrice | null> {
  try {
    const res = await fetch(`${API_URL}/api/trips/${tripId}/my-price`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function getPriceOverrides(tripId: string, token: string): Promise<TripPriceOverride[]> {
  try {
    const res = await fetch(`${API_URL}/api/trips/${tripId}/price-overrides`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}
