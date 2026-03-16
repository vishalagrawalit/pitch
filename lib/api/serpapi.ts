"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth } from "@/lib/supabase/invoke";
import type { SearchLeadsResponse } from "@/lib/leads";

export async function searchLeads(query: string, maxResults = 20): Promise<SearchLeadsResponse> {
  try {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return { success: false, error: "Supabase is not configured." };
    }

    const { data, error } = await invokeWithAuth<SearchLeadsResponse>(
      supabase,
      "serpapi-google-maps",
      { query, maxResults },
    );

    if (error) {
      return { success: false, error: error.message };
    }

    return (data as SearchLeadsResponse) ?? { success: false, error: "No data returned." };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to search leads",
    };
  }
}
