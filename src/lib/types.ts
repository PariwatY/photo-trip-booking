export interface PortfolioImage {
  id: string;
  url: string;
  caption: string;
  location: string;
}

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
  portfolio: PortfolioImage[];
  available: boolean;
  topModel: boolean;
  yearsExperience: number;
  lookbook: string[];
  maxPhotographers: number;
  currentBookings: number;
}

export interface BookingFormData {
  modelId: string;
  startDate: string;
  endDate: string;
  destination: string;
  numPhotographers: number;
  specialRequests: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
}
