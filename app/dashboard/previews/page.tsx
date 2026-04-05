"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardBody, Pagination } from "@heroui/react";
import { toast } from "sonner";

import { PitchGenericLoader } from "@/components/generic-loader";
import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchTextField } from "@/components/ui/fields";
import { PitchCard } from "@/components/ui/pitch-card";
import { getBrowserSessionUser } from "@/lib/auth/client";
import { canTransitionLeadStatus, type SavedLead } from "@/lib/leads";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function PreviewsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [leads, setLeads] = useState<SavedLead[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const pageSize = 9;

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      setIsLoading(true);
      const user = await getBrowserSessionUser(client);

      if (!user) {
        setLeads([]);
        setTotalCount(0);
        setIsLoading(false);
        return;
      }

      setUserId(user.id);

      let query = client
        .from("leads")
        .select("*, preview:client_previews!leads_preview_id_fkey(id, slug)", { count: "exact" })
        .eq("user_id", user.id)
        .in("status", ["pitched", "converted"])
        .order("updated_at", { ascending: false });

      if (search.trim()) {
        query = query.or(
          `business_name.ilike.%${search.trim()}%,website_url.ilike.%${search.trim()}%`,
        );
      }

      const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1);

      if (error) {
        toast.error(error.message);
        setIsLoading(false);
        return;
      }

      setLeads((data as SavedLead[]) ?? []);
      setTotalCount(count ?? 0);
      setIsLoading(false);
    }

    void load();
  }, [page, search, supabase]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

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

    setLeads((current) => current.filter((lead) => lead.id !== leadId));
    setTotalCount((current) => Math.max(0, current - 1));
    toast.success("lead deleted");
  }

  async function handleStatusChange(leadId: string, nextStatus: "converted") {
    const client = supabase;
    if (!client || !userId) return;

    const existingLead = leads.find((lead) => lead.id === leadId);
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

    setLeads((current) =>
      current.map((lead) => (lead.id === leadId ? { ...lead, status: nextStatus } : lead)),
    );
    toast.success("lead updated");
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="My pitches loads your leads with status beyond new and draft." />
      <Card className="pitch_glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">my pitches</p>
              <h1 className="mt-2 text-3xl font-semibold">
                every proposal preview in one place
              </h1>
            </div>
            <PitchTextField
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="search by company or website"
              className="max-w-md"
              aria-label="search pitches"
            />
          </div>

          <div className="flex items-center justify-between gap-3 text-sm text-[rgba(10,15,26,0.55)]">
            <span>{totalCount} leads</span>
            {totalPages > 1 ? (
              <Pagination
                page={page}
                total={totalPages}
                onChange={setPage}
                radius="full"
                size="sm"
                showControls
              />
            ) : null}
          </div>

          {isLoading ? (
            <PitchGenericLoader label="loading your pitches" compact />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {leads.map((lead) => (
                <PitchCard
                  key={lead.id}
                  leadId={lead.id}
                  clientName={lead.business_name}
                  originalUrl={lead.website_url || "no website saved"}
                  status={lead.status}
                  updatedAt={lead.updated_at ?? lead.created_at}
                  locationText={lead.city || lead.address}
                  openHref={lead.preview_id ? `/manage/${lead.preview_id}` : undefined}
                  viewHref={lead.preview?.slug ? `/${lead.preview.slug}` : undefined}
                  createPitchHref={`/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`}
                  onStatusChange={handleStatusChange}
                  onDelete={() => handleDeleteLead(lead.id)}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
