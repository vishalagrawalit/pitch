"use client";

import { useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Chip, Input, Spinner, Tab, Tabs } from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth } from "@/lib/supabase/invoke";

type LeadResult = {
  name: string;
  website: string | null;
  phone: string | null;
  address: string | null;
  rating: number | null;
  category: string | null;
  city: string | null;
};

type StoredLead = {
  id: string;
  business_name: string;
  website_url: string | null;
  city: string | null;
  category: string | null;
  status: string;
};

export default function LeadsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [tab, setTab] = useState("search");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [results, setResults] = useState<LeadResult[]>([]);
  const [savedLeads, setSavedLeads] = useState<StoredLead[]>([]);
  const [isPending, startTransition] = useTransition();

  async function loadSavedLeads() {
    const client = supabase!;
    if (!client) return;
    const { data, error } = await client
      .from("leads")
      .select("id, business_name, website_url, city, category, status")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error(error.message);
      return;
    }

    setSavedLeads((data as StoredLead[]) ?? []);
  }

  async function searchLeads() {
    const client = supabase!;
    if (!client) {
      toast.error("add Supabase env values first.");
      return;
    }

    startTransition(async () => {
      const { data, error } = await invokeWithAuth(client, "serpapi-places", {
        query: deferredQuery,
        maxResults: 12,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      const payload = (data as { results?: LeadResult[] } | null) ?? null;
      setResults(payload?.results ?? []);
    });
  }

  async function saveLead(lead: LeadResult) {
    const client = supabase!;
    if (!client) return;

    const { data: authData } = await client.auth.getUser();
    if (!authData.user) {
      toast.error("sign in first.");
      return;
    }

    const { error } = await client.from("leads").insert({
      user_id: authData.user.id,
      business_name: lead.name,
      website_url: lead.website,
      phone: lead.phone,
      address: lead.address,
      city: lead.city,
      category: lead.category,
      rating: lead.rating,
      source_query: deferredQuery,
    } as never);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`${lead.name} saved.`);
    await loadSavedLeads();
  }

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function loadInitialLeads() {
      const { data, error } = await client
        .from("leads")
        .select("id, business_name, website_url, city, category, status")
        .order("created_at", { ascending: false });

      if (error) {
        toast.error(error.message);
        return;
      }

      setSavedLeads((data as StoredLead[]) ?? []);
    }

    void loadInitialLeads();
  }, [supabase]);

  return (
    <div className="space-y-6">
      <SetupWarning title="Lead search calls your real `serpapi-places` edge function." />

      <div className="glass-panel rounded-[30px] p-6">
        <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))} color="primary" variant="underlined">
          <Tab key="search" title="Search" />
          <Tab key="saved" title="My Leads" />
        </Tabs>

        {tab === "search" ? (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col gap-3 md:flex-row">
              <Input
                value={query}
                onValueChange={setQuery}
                placeholder="barbers in amsterdam"
                variant="bordered"
                radius="lg"
              />
              <Button color="primary" radius="full" isLoading={isPending} onPress={searchLeads}>
                search leads
              </Button>
            </div>
            {isPending ? (
              <div className="flex min-h-32 items-center justify-center">
                <Spinner color="primary" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {results.map((lead, index) => (
                  <Card key={`${lead.name}-${index}`} className="glass-panel">
                    <CardBody className="gap-3 p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                          {lead.name}
                        </h3>
                        <Chip size="sm" variant="flat">
                          {lead.rating ? `${lead.rating} stars` : "unrated"}
                        </Chip>
                      </div>
                      <p className="text-sm text-foreground-600">{lead.address || "no address returned"}</p>
                      <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.25em] text-foreground-400">
                        <span>{lead.category || "category unknown"}</span>
                        <span>{lead.city || "city unknown"}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" color="primary" variant="flat" onPress={() => saveLead(lead)}>
                          save
                        </Button>
                        <Button
                          as={Link}
                          href={`/dashboard/new?company=${encodeURIComponent(lead.name)}&website=${encodeURIComponent(lead.website ?? "")}`}
                          size="sm"
                          variant="light"
                        >
                          create pitch
                        </Button>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-4">
            {savedLeads.map((lead) => (
              <Card key={lead.id} className="glass-panel">
                <CardBody className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold">{lead.business_name}</p>
                    <p className="text-sm text-foreground-600">{lead.website_url || "no website saved"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Chip size="sm" variant="flat">
                      {lead.status}
                    </Chip>
                    <Button
                      as={Link}
                      href={`/dashboard/new?company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`}
                      size="sm"
                      color="primary"
                      variant="flat"
                    >
                      create pitch
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
