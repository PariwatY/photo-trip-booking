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
  const res = await fetch(`${API_URL}/api/models`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch models");
  return res.json();
}

export async function getModel(id: string): Promise<Model | null> {
  const res = await fetch(`${API_URL}/api/models/${id}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch model");
  return res.json();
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
  const res = await fetch(url, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Failed to fetch bookings");
  return res.json();
}

export async function getBooking(id: string, token?: string): Promise<Booking | null> {
  const res = await fetch(`${API_URL}/api/bookings/${id}`, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch booking");
  return res.json();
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
