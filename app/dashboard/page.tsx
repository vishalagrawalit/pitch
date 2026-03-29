"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardBody } from "@heroui/react";
import { toast } from "sonner";

import { PitchGenericLoader } from "@/components/generic-loader";
import {
  dashboardOverviewQueryKey,
  type DashboardOverviewData,
  useDashboardOverview,
} from "@/hooks/useDashboardOverview";
import { MetricCard } from "@/components/metric-card";
import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchCard } from "@/components/ui/pitch-card";
import { canTransitionLeadStatus, type SavedLead } from "@/lib/leads";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function DashboardPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const queryClient = useQueryClient();
  const overviewQuery = useDashboardOverview();
  const overview = overviewQuery.data;
  const userId = overview?.userId ?? null;
  const recentLeads = overview?.recentLeads ?? [];
  const stats = overview?.stats ?? {
    totalPitches: 0,
    totalViews: 0,
    feedback: 0,
    sessionDuration: "0m",
  };

  function updateOverviewCache(updater: (current: DashboardOverviewData) => DashboardOverviewData) {
    queryClient.setQueryData<DashboardOverviewData>(dashboardOverviewQueryKey, (current) => {
      if (!current) return current;
      return updater(current);
    });
  }

  async function handleDeleteLead(leadId: string) {
    const client = supabase;
    if (!client || !userId) return;

    const { error } = await client
      .from("leads")
      .delete()
      .eq("id", leadId)
      .eq("user_id", userId);

    if (error) {
      toast.error(error.message);
      return;
    }

    updateOverviewCache((current) => ({
      ...current,
      recentLeads: current.recentLeads.filter((lead) => lead.id !== leadId),
    }));
    toast.success("lead deleted");
  }

  async function handleStatusChange(leadId: string, nextStatus: "converted") {
    const client = supabase;
    if (!client || !userId) return;

    const existingLead = recentLeads.find((lead) => lead.id === leadId);
    if (!existingLead) return;

    if (!canTransitionLeadStatus(existingLead.status, nextStatus)) {
      toast.error(`cannot move a ${existingLead.status} lead to ${nextStatus}`);
      return;
    }

    const { error } = await client
      .from("leads")
      .update({ status: nextStatus } as never)
      .eq("id", leadId)
      .eq("user_id", userId);

    if (error) {
      toast.error(error.message);
      return;
    }

    updateOverviewCache((current) => ({
      ...current,
      recentLeads: current.recentLeads.map((lead) =>
        lead.id === leadId ? ({ ...lead, status: nextStatus } as SavedLead) : lead,
      ),
    }));
    toast.success("lead updated");
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="Connect Supabase to load your live dashboard numbers." />

      <section
        className="rounded-[2rem] border border-white/60 bg-[rgba(255,255,255,0.42)] p-6 backdrop-blur-2xl"
        style={{
          boxShadow:
            "0 20px 70px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.72)",
        }}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.45)]">
              overview
            </p>
            <h2 className="mt-4 text-4xl font-[260] leading-[0.95] tracking-[-0.06em] text-[#0A0F1A] sm:text-5xl">
              your proposal workspace, in the same calm system.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-[rgba(10,15,26,0.62)]">
              keep an eye on live pitches, view momentum, and jump back into the previews that
              need attention.
            </p>
          </div>
          <PitchButton
            as={Link}
            href="/dashboard/new"
            radius="full"
            className="h-12 bg-[#4DA6FF] px-6 text-[#0A0F1A]"
          >
            new pitch
          </PitchButton>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Pitches" value={stats.totalPitches} helper="all previews in your workspace" />
        <MetricCard label="Total Views" value={stats.totalViews} helper="all tracked public visits" />
        <MetricCard label="Feedback Received" value={stats.feedback} helper="client comments waiting on you" />
        <MetricCard label="Avg Session Duration" value={stats.sessionDuration} helper="how long prospects stick around" />
      </section>

      <section
        className="rounded-[2rem] border border-white/60 bg-[rgba(255,255,255,0.42)] p-6 backdrop-blur-2xl"
        style={{
          boxShadow:
            "0 20px 70px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.72)",
        }}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-[0.72rem] uppercase tracking-[0.35em] text-[rgba(10,15,26,0.45)]">
              recent leads
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[#0A0F1A]">
              the latest leads in your pipeline
            </h2>
          </div>
          <PitchButton
            as={Link}
            href="/dashboard/new"
            radius="full"
            className="bg-white/80 text-[#0A0F1A]"
          >
            new pitch
          </PitchButton>
        </div>

        {overviewQuery.isLoading ? (
          <PitchGenericLoader label="pulling in your latest leads" compact />
        ) : recentLeads.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recentLeads.map((lead) => (
              <PitchCard
                key={lead.id}
                leadId={lead.id}
                clientName={lead.business_name}
                originalUrl={lead.website_url || "no website saved"}
                status={lead.status}
                updatedAt={lead.updated_at ?? lead.created_at}
                locationText={lead.city || lead.address}
                createPitchHref={`/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`}
                openHref={lead.preview_id ? `/manage/${lead.preview_id}` : undefined}
                viewHref={lead.preview?.slug ? `/${lead.preview.slug}` : undefined}
                onStatusChange={handleStatusChange}
                onDelete={() => handleDeleteLead(lead.id)}
              />
            ))}
          </div>
        ) : (
          <Card className="border border-dashed border-[rgba(10,15,26,0.15)] bg-white/55">
            <CardBody className="gap-2 p-8 text-center text-[rgba(10,15,26,0.62)]">
              <p className="text-lg font-semibold text-[#0A0F1A]">no leads yet</p>
              <p>save a few leads and they’ll show up here ordered by the latest update.</p>
            </CardBody>
          </Card>
        )}
      </section>
    </div>
  );
}
