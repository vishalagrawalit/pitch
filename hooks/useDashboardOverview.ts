"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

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

  return useQuery({
    queryKey: dashboardOverviewQueryKey,
    queryFn: async (): Promise<DashboardOverviewData> => {
      if (!supabase) {
        return {
          userId: null,
          recentLeads: [],
          stats: {
            totalPitches: 0,
            totalViews: 0,
            feedback: 0,
            sessionDuration: "0m",
          },
        };
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return {
          userId: null,
          recentLeads: [],
          stats: {
            totalPitches: 0,
            totalViews: 0,
            feedback: 0,
            sessionDuration: "0m",
          },
        };
      }

      const [
        { count: previewCount, error: previewCountError },
        { data: leadsData, error: leadsError },
        { data: visitData },
        { data: feedbackData },
      ] = await Promise.all([
        supabase.from("client_previews").select("id", { count: "exact", head: true }),
        supabase
          .from("leads")
          .select("*, preview:client_previews!leads_preview_id_fkey(id, slug)")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(3),
        supabase.from("preview_visits").select("session_duration"),
        supabase.from("client_feedback").select("id"),
      ]);

      if (previewCountError) throw previewCountError;
      if (leadsError) throw leadsError;

      const visits = (visitData as VisitRow[] | null) ?? [];
      const feedback = (feedbackData as { id: string }[] | null) ?? [];
      const leads = (leadsData as SavedLead[] | null) ?? [];
      const totalDuration = visits.reduce((sum, visit) => sum + (visit.session_duration ?? 0), 0);
      const avgDuration = visits.length ? Math.round(totalDuration / visits.length) : 0;

      return {
        userId: user.id,
        recentLeads: leads,
        stats: {
          totalPitches: previewCount ?? 0,
          totalViews: visits.length,
          feedback: feedback.length,
          sessionDuration: formatDuration(avgDuration),
        },
      };
    },
    enabled: Boolean(supabase),
  });
}
