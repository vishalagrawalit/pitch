"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { LeadFilters, LeadSort, SavedLead, SerpAPILead } from "@/lib/leads";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function useLeads() {
  const queryClient = useQueryClient();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [filters, setFilters] = useState<LeadFilters>({});
  const [sort, setSort] = useState<LeadSort>({ field: "created_at", direction: "desc" });

  const userQuery = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      if (!supabase) return null;
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
    enabled: !!supabase,
  });

  const userId = userQuery.data?.id ?? null;

  const savedLeadsQuery = useQuery({
    queryKey: ["leads", userId, filters, sort],
    queryFn: async () => {
      if (!supabase || !userId) return [];

      let query = supabase.from("leads").select("*").eq("user_id", userId);

      if (filters.status) query = query.eq("status", filters.status);
      if (filters.city) query = query.eq("city", filters.city);
      if (filters.category) query = query.eq("category", filters.category);

      query = query.order(sort.field, { ascending: sort.direction === "asc" });

      const { data, error } = await query;
      if (error) throw error;

      return ((data as SavedLead[] | null) ?? []).map((lead) => ({
        ...lead,
        source_query: lead.source_query ?? "",
      }));
    },
    enabled: Boolean(supabase && userId),
  });

  const filterOptionsQuery = useQuery({
    queryKey: ["leads-filter-options", userId],
    queryFn: async () => {
      if (!supabase || !userId) return { cities: [], categories: [] };

      const { data, error } = await supabase
        .from("leads")
        .select("city, category")
        .eq("user_id", userId);

      if (error) throw error;

      const rows = ((data as { city: string | null; category: string | null }[] | null) ?? []);
      const cities = [...new Set(rows.map((lead) => lead.city).filter(Boolean))] as string[];
      const categories = [...new Set(rows.map((lead) => lead.category).filter(Boolean))] as string[];

      return { cities, categories };
    },
    enabled: Boolean(supabase && userId),
  });

  async function checkExistingLeads(urls: string[]) {
    if (!supabase || !userId || !urls.length) return new Set<string>();

    const validUrls = urls.filter(Boolean);
    if (!validUrls.length) return new Set<string>();

    const { data, error } = await supabase
      .from("leads")
      .select("website_url")
      .eq("user_id", userId)
      .in("website_url", validUrls);

    if (error) throw error;

    const rows = ((data as { website_url: string | null }[] | null) ?? []);
    return new Set(rows.map((entry) => entry.website_url).filter(Boolean) as string[]);
  }

  const saveLeadMutation = useMutation({
    mutationFn: async ({
      lead,
      sourceQuery,
    }: {
      lead: SerpAPILead;
      sourceQuery: string;
    }) => {
      if (!supabase || !userId) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("leads")
        .insert({
          user_id: userId,
          business_name: lead.business_name,
          website_url: lead.website_url,
          email: lead.email,
          phone: lead.phone,
          address: lead.address,
          city: lead.city,
          category: lead.category,
          rating: lead.rating,
          source_query: sourceQuery,
          status: "new",
        } as never)
        .select("*")
        .single();

      if (error) throw error;
      return data as SavedLead;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["leads-filter-options"] });
      toast.success("lead saved");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to save lead");
    },
  });

  const saveAllLeadsMutation = useMutation({
    mutationFn: async ({
      leads,
      sourceQuery,
      existingUrls,
    }: {
      leads: SerpAPILead[];
      sourceQuery: string;
      existingUrls: Set<string>;
    }) => {
      if (!supabase || !userId) throw new Error("Not authenticated");

      const newLeads = leads.filter(
        (lead) => lead.website_url && !existingUrls.has(lead.website_url),
      );

      if (!newLeads.length) {
        return { saved: 0, skipped: leads.length };
      }

      const { data, error } = await supabase
        .from("leads")
        .insert(
          newLeads.map((lead) => ({
            user_id: userId,
            business_name: lead.business_name,
            website_url: lead.website_url,
            email: lead.email,
            phone: lead.phone,
            address: lead.address,
            city: lead.city,
            category: lead.category,
            rating: lead.rating,
            source_query: sourceQuery,
            status: "new" as const,
          })) as never,
        )
        .select("*");

      if (error) throw error;

      return {
        saved: data?.length ?? 0,
        skipped: leads.length - newLeads.length,
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["leads-filter-options"] });
      if (result.saved > 0) {
        toast.success(
          `saved ${result.saved} new leads${result.skipped ? ` (${result.skipped} already saved)` : ""}`,
        );
      } else {
        toast("all leads already saved");
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to save leads");
    },
  });

  const deleteLeadsMutation = useMutation({
    mutationFn: async (leadIds: string[]) => {
      if (!supabase || !userId) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("leads")
        .delete()
        .eq("user_id", userId)
        .in("id", leadIds);

      if (error) throw error;
      return leadIds.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["leads-filter-options"] });
      toast.success(`deleted ${count} lead${count === 1 ? "" : "s"}`);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to delete leads");
    },
  });

  const updateLeadStatusMutation = useMutation({
    mutationFn: async ({
      leadId,
      status,
      previewId,
    }: {
      leadId: string;
      status: "new" | "pitched" | "converted";
      previewId?: string | null;
    }) => {
      if (!supabase || !userId) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("leads")
        .update({
          status,
          ...(previewId !== undefined ? { preview_id: previewId } : {}),
        } as never)
        .eq("id", leadId)
        .eq("user_id", userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });

  return {
    savedLeads: savedLeadsQuery.data ?? [],
    isLoading: savedLeadsQuery.isLoading || userQuery.isLoading,
    filterOptions: filterOptionsQuery.data ?? { cities: [], categories: [] },
    filters,
    setFilters,
    sort,
    setSort,
    checkExistingLeads,
    saveLead: saveLeadMutation.mutateAsync,
    saveAllLeads: saveAllLeadsMutation.mutateAsync,
    deleteLeads: deleteLeadsMutation.mutateAsync,
    updateLeadStatus: updateLeadStatusMutation.mutateAsync,
    refetch: savedLeadsQuery.refetch,
    isSaving: saveLeadMutation.isPending || saveAllLeadsMutation.isPending,
    isDeleting: deleteLeadsMutation.isPending,
    userId,
  };
}
