"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  canTransitionLeadStatus,
  type LeadFilters,
  type LeadSort,
  type SavedLead,
  type SerpAPILead,
} from "@/lib/leads";
import { getBrowserSessionUser } from "@/lib/auth/client";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function useLeads() {
  const queryClient = useQueryClient();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [filters, setFiltersState] = useState<LeadFilters>({});
  const [sort, setSortState] = useState<LeadSort>({ field: "updated_at", direction: "desc" });
  const [page, setPage] = useState(1);
  const pageSize = 9;

  function setFilters(filters: LeadFilters) {
    setPage(1);
    setFiltersState(filters);
  }

  function setSort(sort: LeadSort) {
    setPage(1);
    setSortState(sort);
  }

  const userQuery = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => {
      if (!supabase) return null;
      return getBrowserSessionUser(supabase);
    },
    enabled: !!supabase,
    staleTime: 5 * 60_000,
  });

  const userId = userQuery.data?.id ?? null;

  const savedLeadsQuery = useQuery({
    queryKey: ["leads", userId, filters, sort, page],
    queryFn: async () => {
      if (!supabase || !userId) return { leads: [], totalCount: 0 };

      let query = supabase
        .from("leads")
        .select("*, preview:client_previews!leads_preview_id_fkey(id, slug)", { count: "exact" })
        .eq("user_id", userId);

      if (filters.status) query = query.eq("status", filters.status);
      if (filters.city) query = query.eq("city", filters.city);
      if (filters.category) query = query.eq("category", filters.category);

      query = query.order(sort.field, { ascending: sort.direction === "asc" });
      query = query.range((page - 1) * pageSize, page * pageSize - 1);

      const { data, error, count } = await query;
      if (error) throw error;

      return {
        leads: ((data as SavedLead[] | null) ?? []).map((lead) => ({
          ...lead,
          source_query: lead.source_query ?? "",
        })),
        totalCount: count ?? 0,
      };
    },
    enabled: Boolean(supabase && userId),
    staleTime: 60_000,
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
    staleTime: 5 * 60_000,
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
          google_maps_url: lead.google_maps_url,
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
            google_maps_url: lead.google_maps_url,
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
      status: "new" | "draft" | "pitched" | "converted";
      previewId?: string | null;
    }) => {
      if (!supabase || !userId) throw new Error("Not authenticated");

      const { data: existingLead, error: existingLeadError } = await supabase
        .from("leads")
        .select("status")
        .eq("id", leadId)
        .eq("user_id", userId)
        .single();

      if (existingLeadError) throw existingLeadError;

      const currentStatus = (existingLead as { status: SavedLead["status"] } | null)?.status;

      if (!currentStatus) {
        throw new Error("lead not found");
      }

      if (currentStatus === status) {
        return;
      }

      if (!canTransitionLeadStatus(currentStatus, status)) {
        throw new Error(`cannot move a ${currentStatus} lead to ${status}`);
      }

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
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update lead status");
    },
  });

  return {
    savedLeads: savedLeadsQuery.data?.leads ?? [],
    totalSavedLeads: savedLeadsQuery.data?.totalCount ?? 0,
    currentPage: page,
    setCurrentPage: setPage,
    totalPages: Math.max(1, Math.ceil((savedLeadsQuery.data?.totalCount ?? 0) / pageSize)),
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
