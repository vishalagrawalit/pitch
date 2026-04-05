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
  google_maps_url?: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  category: string | null;
  rating: number | null;
  source_query: string;
  status: "new" | "draft" | "pitched" | "converted";
  preview_id: string | null;
  preview?: {
    id: string;
    slug: string;
  } | null;
  scraped_content?: Record<string, unknown> | null;
  created_at: string;
  updated_at?: string;
};

export type LeadStatus = SavedLead["status"];

const leadStatusTransitions: Record<LeadStatus, LeadStatus[]> = {
  new: ["draft"],
  draft: ["pitched"],
  pitched: ["converted"],
  converted: [],
};

export function getAllowedLeadStatusTransitions(status: LeadStatus): LeadStatus[] {
  return leadStatusTransitions[status];
}

export function canTransitionLeadStatus(from: LeadStatus, to: LeadStatus) {
  return leadStatusTransitions[from].includes(to);
}

export interface LeadFilters {
  status?: LeadStatus | null;
  city?: string | null;
  category?: string | null;
}

export interface LeadSort {
  field: "updated_at";
  direction: "asc" | "desc";
}
