"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuthSession } from "@/components/auth-session-provider";
import type { SavedLead } from "@/lib/leads";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/utils";

type VisitRow = {
  session_duration: number | null;
};

export type DashboardOverviewData = {
  userId: string | null;
  recentLeads: SavedLead[];
  stats: {
    totalPitches: number;
    totalViews: number;
    feedback: number;
    sessionDuration: string;
  };
};

export const dashboardOverviewQueryKey = ["dashboard-overview"] as const;

export function useDashboardOverview() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const auth = useAuthSession();
  const userId = auth.userId;

  return useQuery({
    queryKey: dashboardOverviewQueryKey,
    queryFn: async (): Promise<DashboardOverviewData> => {
      if (!supabase || !userId) {
        return {
          userId,
          recentLeads: [],
          stats: {
            totalPitches: 0,
            totalViews: 0,
            feedback: 0,
            sessionDuration: "0m",
          },
        };
      }

      const [{ data: previewRows, error: previewRowsError }, { data: leadsData, error: leadsError }] =
        await Promise.all([
          supabase.from("client_previews").select("id").eq("user_id", userId),
          supabase
            .from("leads")
            .select("*, preview:client_previews!leads_preview_id_fkey(id, slug)")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .limit(3),
        ]);

      if (previewRowsError) throw previewRowsError;
      if (leadsError) throw leadsError;

      const previewIds = ((previewRows as { id: string }[] | null) ?? []).map((preview) => preview.id);
      const previewCount = previewIds.length;
      const [visitResult, feedbackResult] = previewIds.length
        ? await Promise.all([
            supabase.from("preview_visits").select("session_duration").in("preview_id", previewIds),
            supabase.from("client_feedback").select("id", { count: "exact", head: true }).in("preview_id", previewIds),
          ])
        : [
            { data: [] as VisitRow[], error: null },
            { count: 0, error: null },
          ];

      if (visitResult.error) throw visitResult.error;
      if (feedbackResult.error) throw feedbackResult.error;

      const visits = (visitResult.data as VisitRow[] | null) ?? [];
      const leads = (leadsData as SavedLead[] | null) ?? [];
      const totalDuration = visits.reduce((sum, visit) => sum + (visit.session_duration ?? 0), 0);
      const avgDuration = visits.length ? Math.round(totalDuration / visits.length) : 0;

      return {
        userId,
        recentLeads: leads,
        stats: {
          totalPitches: previewCount,
          totalViews: visits.length,
          feedback: feedbackResult.count ?? 0,
          sessionDuration: formatDuration(avgDuration),
        },
      };
    },
    enabled: Boolean(supabase && userId),
    staleTime: 120_000,
  });
}
