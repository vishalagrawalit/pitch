export interface LeadMapsContext {
  bio: string | null;
  details: string[];
  reviews: string[];
  google_maps_url: string | null;
  source_text: string;
}

export interface SerpAPILead {
  business_name: string;
  website_url: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  category: string | null;
  rating: number | null;
  google_maps_url: string | null;
  maps_context: LeadMapsContext;
}

export interface SearchLeadsResponse {
  success: boolean;
  data?: SerpAPILead[];
  error?: string;
}

export type SavedLead = {
  id: string;
  user_id: string;
  business_name: string;
  website_url: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  category: string | null;
  rating: number | null;
  source_query: string;
  status: "new" | "pitched" | "converted";
  preview_id: string | null;
  created_at: string;
};

export interface LeadFilters {
  status?: "new" | "pitched" | "converted" | null;
  city?: string | null;
  category?: string | null;
}

export interface LeadSort {
  field: "created_at" | "rating" | "business_name";
  direction: "asc" | "desc";
}
