"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Input,
  Skeleton,
  Tab,
  Tabs,
} from "@heroui/react";
import { toast } from "sonner";

import { searchLeads } from "@/lib/api/serpapi";
import type { SavedLead, SerpAPILead } from "@/lib/leads";
import { SetupWarning } from "@/components/setup-warning";
import { LeadCard } from "@/components/leads/LeadCard";
import { SavedLeadsList } from "@/components/leads/SavedLeadsList";
import { useLeads } from "@/hooks/useLeads";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 260,
      damping: 20,
    },
  },
};

export default function LeadsPage() {
  const router = useRouter();
  const [tab, setTab] = useState("search");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SerpAPILead[]>([]);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [leadNotes, setLeadNotes] = useState<Record<string, string>>({});
  const [isSearching, startSearch] = useTransition();
  const [isCreatingPitch, startCreatePitch] = useTransition();
  const {
    savedLeads,
    isLoading,
    filterOptions,
    filters,
    setFilters,
    sort,
    setSort,
    checkExistingLeads,
    saveLead,
    saveAllLeads,
    deleteLeads,
    updateLeadStatus,
    isSaving,
    isDeleting,
  } = useLeads();

  const selectedLeads = useMemo(
    () => savedLeads.filter((lead) => selectedIds.includes(lead.id)),
    [savedLeads, selectedIds],
  );
  const websiteResults = useMemo(
    () => searchResults.filter((lead) => Boolean(lead.website_url)),
    [searchResults],
  );
  const noWebsiteResults = useMemo(
    () => searchResults.filter((lead) => !lead.website_url),
    [searchResults],
  );

  function getLeadKey(lead: Pick<SerpAPILead, "business_name" | "google_maps_url">) {
    return `${lead.business_name}::${lead.google_maps_url ?? "no-maps-url"}`;
  }

  function buildMapsSeedText(lead: SerpAPILead, notes: string) {
    return [
      lead.maps_context.source_text,
      notes.trim() ? `extra notes from user:\n${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  function storeMapsDraft(contextKey: string, payload: { sourceText: string; googleMapsUrl: string | null }) {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem(
      contextKey,
      JSON.stringify({
        sourceText: payload.sourceText,
        googleMapsUrl: payload.googleMapsUrl,
      }),
    );
  }

  function toggleLeadSelection(leadId: string, selected: boolean) {
    setSelectedIds((current) =>
      selected ? [...new Set([...current, leadId])] : current.filter((id) => id !== leadId),
    );
  }

  async function runSearch() {
    if (!query.trim()) {
      toast.error("type a business + location first");
      return;
    }

    startSearch(async () => {
      const response = await searchLeads(query.trim(), 20);
      if (!response.success) {
        toast.error(response.error ?? "failed to search leads");
        setSearchResults([]);
        setSavedUrls(new Set());
        return;
      }

      const nextResults = response.data ?? [];
      setSearchResults(nextResults);

      const existing = await checkExistingLeads(
        nextResults.map((lead) => lead.website_url).filter(Boolean) as string[],
      );
      setSavedUrls(existing);
    });
  }

  async function handleSaveLead(lead: SerpAPILead) {
    await saveLead({ lead, sourceQuery: query.trim() });
    if (lead.website_url) {
      setSavedUrls((current) => new Set([...current, lead.website_url!]));
    }
  }

  async function handleSaveAll() {
    const existingUrls = await checkExistingLeads(
      searchResults.map((lead) => lead.website_url).filter(Boolean) as string[],
    );

    await saveAllLeads({
      leads: searchResults,
      sourceQuery: query.trim(),
      existingUrls,
    });

    setSavedUrls(
      new Set([
        ...existingUrls,
        ...searchResults.map((lead) => lead.website_url).filter(Boolean),
      ] as string[]),
    );
  }

  function routeToPitch(lead: Pick<SavedLead, "id" | "business_name" | "website_url">) {
    startCreatePitch(async () => {
      await updateLeadStatus({ leadId: lead.id, status: "pitched" });
      router.push(
        `/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`,
      );
    });
  }

  function routeToPitchFromMaps(
    lead: Pick<SavedLead, "id" | "business_name">,
    mapsPayload: { sourceText: string; googleMapsUrl: string | null },
  ) {
    startCreatePitch(async () => {
      await updateLeadStatus({ leadId: lead.id, status: "pitched" });
      const contextKey = `maps-context:${lead.id}`;
      storeMapsDraft(contextKey, mapsPayload);
      router.push(
        `/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&source=maps&contextKey=${encodeURIComponent(contextKey)}`,
      );
    });
  }

  async function handleCreatePitchFromSearch(lead: SerpAPILead) {
    const notes = leadNotes[getLeadKey(lead)] ?? "";

    if (!lead.website_url) {
      const existingLead = savedLeads.find(
        (savedLead) =>
          !savedLead.website_url &&
          savedLead.business_name.toLowerCase() === lead.business_name.toLowerCase(),
      );

      if (existingLead) {
        routeToPitchFromMaps(existingLead, {
          sourceText: buildMapsSeedText(lead, notes),
          googleMapsUrl: lead.google_maps_url,
        });
        return;
      }

      const createdLead = await saveLead({
        lead,
        sourceQuery: query.trim(),
      });

      routeToPitchFromMaps(
        {
          id: createdLead.id,
          business_name: createdLead.business_name,
        },
        {
          sourceText: buildMapsSeedText(lead, notes),
          googleMapsUrl: lead.google_maps_url,
        },
      );
      return;
    }

    const existingLead = savedLeads.find(
      (savedLead) => savedLead.website_url && savedLead.website_url === lead.website_url,
    );

    if (existingLead) {
      routeToPitch(existingLead);
      return;
    }

    const createdLead = await saveLead({
      lead,
      sourceQuery: query.trim(),
    });

    routeToPitch({
      id: createdLead.id,
      business_name: createdLead.business_name,
      website_url: createdLead.website_url,
    });
  }

  async function handleDeleteLead(leadId: string) {
    await deleteLeads([leadId]);
    setSelectedIds((current) => current.filter((id) => id !== leadId));
  }

  async function handleDeleteSelected() {
    await deleteLeads(selectedIds);
    setSelectedIds([]);
  }

  function handleCreateSelectedPitches() {
    const leadWithWebsite = selectedLeads.find((lead) => Boolean(lead.website_url));
    if (!leadWithWebsite) {
      toast.error("pick at least one lead with a website");
      return;
    }

    if (selectedLeads.length > 1) {
      toast("starting with the first selected lead");
    }

    routeToPitch(leadWithWebsite);
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="Lead discovery uses your real `serpapi-google-maps` edge function and live `leads` table." />

      <Card className="glass-panel rounded-[32px] border-white/60">
        <CardBody className="gap-6 p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">
                lead discovery
              </p>
              <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
                find local businesses and turn them into pitch-ready leads
              </h1>
            </div>
            {tab === "search" && searchResults.length ? (
              <Button
                color="primary"
                radius="full"
                variant="flat"
                onPress={handleSaveAll}
                isLoading={isSaving}
              >
                save all
              </Button>
            ) : null}
          </div>

          <Tabs
            selectedKey={tab}
            onSelectionChange={(key) => setTab(String(key))}
            color="primary"
            variant="underlined"
          >
            <Tab key="search" title="search" />
            <Tab
              key="saved"
              title={
                <div className="flex items-center gap-2">
                  <span>my leads</span>
                  <Chip size="sm" variant="flat">
                    {savedLeads.length}
                  </Chip>
                </div>
              }
            />
          </Tabs>

          {tab === "search" ? (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 lg:flex-row">
                <Input
                  value={query}
                  onValueChange={setQuery}
                  placeholder="barbers in zaandam"
                  variant="bordered"
                  radius="lg"
                  aria-label="search local businesses"
                />
                <Button
                  color="primary"
                  radius="full"
                  onPress={runSearch}
                  isLoading={isSearching}
                >
                  search
                </Button>
              </div>

              {isSearching ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Card key={index} className="glass-panel rounded-[28px] border-white/60">
                      <CardBody className="gap-4 p-5">
                        <Skeleton className="h-6 w-2/3 rounded-full" />
                        <Skeleton className="h-4 w-1/2 rounded-full" />
                        <Skeleton className="h-4 w-full rounded-full" />
                        <Skeleton className="h-4 w-3/4 rounded-full" />
                        <Skeleton className="h-10 w-full rounded-full" />
                      </CardBody>
                    </Card>
                  ))}
                </div>
              ) : searchResults.length ? (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">
                          has website
                        </p>
                        <h2 className="mt-1 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                          follow the normal scrape flow
                        </h2>
                      </div>
                      <Chip size="sm" variant="flat">
                        {websiteResults.length}
                      </Chip>
                    </div>
                    {websiteResults.length ? (
                      <motion.div
                        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                      >
                        {websiteResults.map((lead, index) => (
                          <motion.div key={`${lead.business_name}-${index}`} variants={itemVariants}>
                            <LeadCard
                              lead={lead}
                              isSaved={Boolean(lead.website_url && savedUrls.has(lead.website_url))}
                              onSave={() => handleSaveLead(lead)}
                              onCreatePitch={() => handleCreatePitchFromSearch(lead)}
                              isSaving={isSaving}
                              isCreatingPitch={isCreatingPitch}
                            />
                          </motion.div>
                        ))}
                      </motion.div>
                    ) : (
                      <Card className="border border-dashed border-foreground-200 bg-white/55">
                        <CardBody className="p-6 text-sm text-foreground-600">
                          nothing in this search came back with a website.
                        </CardBody>
                      </Card>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">
                          no website
                        </p>
                        <h2 className="mt-1 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                          build from google maps details + your notes
                        </h2>
                      </div>
                      <Chip size="sm" variant="flat">
                        {noWebsiteResults.length}
                      </Chip>
                    </div>
                    {noWebsiteResults.length ? (
                      <motion.div
                        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                      >
                        {noWebsiteResults.map((lead, index) => {
                          const key = getLeadKey(lead);
                          return (
                            <motion.div key={`${lead.business_name}-maps-${index}`} variants={itemVariants}>
                              <LeadCard
                                lead={lead}
                                onSave={() => handleSaveLead(lead)}
                                onCreatePitch={() => handleCreatePitchFromSearch(lead)}
                                notes={leadNotes[key] ?? ""}
                                onNotesChange={(value) =>
                                  setLeadNotes((current) => ({ ...current, [key]: value }))
                                }
                                isSaving={isSaving}
                                isCreatingPitch={isCreatingPitch}
                              />
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    ) : (
                      <Card className="border border-dashed border-foreground-200 bg-white/55">
                        <CardBody className="p-6 text-sm text-foreground-600">
                          every business in this search has a website, so there’s no maps-only group right now.
                        </CardBody>
                      </Card>
                    )}
                  </div>
                </div>
              ) : (
                <Card className="border border-dashed border-foreground-200 bg-white/55">
                  <CardBody className="p-8 text-center text-foreground-600">
                    search a niche + location and we’ll pull back real local leads.
                  </CardBody>
                </Card>
              )}
            </div>
          ) : (
            <SavedLeadsList
              leads={savedLeads}
              filters={filters}
              onFiltersChange={setFilters}
              sort={sort}
              onSortChange={setSort}
              cities={filterOptions.cities}
              categories={filterOptions.categories}
              selectedIds={selectedIds}
              onToggleLead={toggleLeadSelection}
              onSelectAll={() => setSelectedIds(savedLeads.map((lead) => lead.id))}
              onDeselectAll={() => setSelectedIds([])}
              onDeleteSelected={handleDeleteSelected}
              onCreatePitches={handleCreateSelectedPitches}
              onDeleteLead={handleDeleteLead}
              onStatusChange={(leadId, status) => updateLeadStatus({ leadId, status })}
              isDeleting={isDeleting || isLoading}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
