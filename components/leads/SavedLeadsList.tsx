"use client";

import { Pagination } from "@heroui/react";

import { PitchCard } from "@/components/ui/pitch-card";
import type { LeadFilters, LeadSort, SavedLead } from "@/lib/leads";
import { LeadFiltersBar } from "@/components/leads/LeadFilters";

interface SavedLeadsListProps {
  leads: SavedLead[];
  totalCount: number;
  filters: LeadFilters;
  onFiltersChange: (filters: LeadFilters) => void;
  sort: LeadSort;
  onSortChange: (sort: LeadSort) => void;
  cities: string[];
  categories: string[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onDeleteLead: (leadId: string) => void;
  onStatusChange: (leadId: string, status: SavedLead["status"]) => void;
}

export function SavedLeadsList({
  leads,
  totalCount,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  cities,
  categories,
  currentPage,
  totalPages,
  onPageChange,
  onDeleteLead,
  onStatusChange,
}: SavedLeadsListProps) {
  return (
    <div className="space-y-4">
      <LeadFiltersBar
        filters={filters}
        onFiltersChange={onFiltersChange}
        sort={sort}
        onSortChange={onSortChange}
        cities={cities}
        categories={categories}
      />

      <div className="flex items-center justify-between gap-3 text-sm text-[rgba(10,15,26,0.55)]">
        <span>{totalCount} leads</span>
        {totalPages > 1 ? (
          <Pagination
            page={currentPage}
            total={totalPages}
            onChange={onPageChange}
            radius="full"
            size="sm"
            showControls
          />
        ) : null}
      </div>

      <div className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
        {leads.map((lead) => (
          <PitchCard
            key={lead.id}
            leadId={lead.id}
            clientName={lead.business_name}
            originalUrl={lead.website_url || "no website saved"}
            status={lead.status}
            updatedAt={lead.updated_at ?? lead.created_at}
            locationText={lead.city || lead.address}
            mapsHref={lead.google_maps_url ?? null}
            createPitchHref={`/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`}
            openHref={lead.preview_id ? `/manage/${lead.preview_id}` : undefined}
            viewHref={lead.preview?.slug ? `/${lead.preview.slug}` : undefined}
            onStatusChange={onStatusChange}
            onDelete={() => onDeleteLead(lead.id)}
          />
        ))}
      </div>
    </div>
  );
}
