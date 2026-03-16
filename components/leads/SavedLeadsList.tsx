"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Button,
  Card,
  CardBody,
  Checkbox,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import { MoreHorizontal } from "lucide-react";

import type { LeadFilters, LeadSort, SavedLead } from "@/lib/leads";
import { BulkActionsBar } from "@/components/leads/BulkActionsBar";
import { LeadFiltersBar } from "@/components/leads/LeadFilters";
import { LeadStatusChip } from "@/components/leads/lead-utils";

interface SavedLeadsListProps {
  leads: SavedLead[];
  filters: LeadFilters;
  onFiltersChange: (filters: LeadFilters) => void;
  sort: LeadSort;
  onSortChange: (sort: LeadSort) => void;
  cities: string[];
  categories: string[];
  selectedIds: string[];
  onToggleLead: (leadId: string, selected: boolean) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDeleteSelected: () => void;
  onCreatePitches: () => void;
  onDeleteLead: (leadId: string) => void;
  onStatusChange: (leadId: string, status: SavedLead["status"]) => void;
  isDeleting?: boolean;
}

export function SavedLeadsList({
  leads,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  cities,
  categories,
  selectedIds,
  onToggleLead,
  onSelectAll,
  onDeselectAll,
  onDeleteSelected,
  onCreatePitches,
  onDeleteLead,
  onStatusChange,
  isDeleting = false,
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

      <BulkActionsBar
        selectedCount={selectedIds.length}
        totalCount={leads.length}
        onSelectAll={onSelectAll}
        onDeselectAll={onDeselectAll}
        onDelete={onDeleteSelected}
        onCreatePitches={onCreatePitches}
        isDeleting={isDeleting}
        hasWebsites={leads.some((lead) => selectedIds.includes(lead.id) && Boolean(lead.website_url))}
      />

      <div className="space-y-3">
        {leads.map((lead) => (
          <Card key={lead.id} className="glass-panel rounded-[24px] border-white/60">
            <CardBody className="gap-4 p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <Checkbox
                    isSelected={selectedIds.includes(lead.id)}
                    onValueChange={(selected) => onToggleLead(lead.id, selected)}
                    aria-label={`select ${lead.business_name}`}
                  />
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                        {lead.business_name}
                      </p>
                      <LeadStatusChip status={lead.status} />
                    </div>
                    <p className="text-sm text-foreground-600">
                      {lead.website_url || "no website saved"}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.22em] text-foreground-400">
                      {lead.city ? <span>{lead.city}</span> : null}
                      {lead.category ? <span>{lead.category}</span> : null}
                      {lead.rating ? <span>{lead.rating.toFixed(1)} stars</span> : null}
                      <span>
                        added {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    as={Link}
                    href={`/dashboard/new?leadId=${lead.id}&company=${encodeURIComponent(lead.business_name)}&website=${encodeURIComponent(lead.website_url ?? "")}`}
                    color="secondary"
                    radius="full"
                    variant="flat"
                    isDisabled={!lead.website_url}
                  >
                    create pitch
                  </Button>

                  <Dropdown>
                    <DropdownTrigger>
                      <Button isIconOnly radius="full" variant="light">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu aria-label={`actions for ${lead.business_name}`}>
                      {lead.website_url ? (
                        <DropdownItem key="visit" href={lead.website_url} target="_blank">
                          visit website
                        </DropdownItem>
                      ) : null}
                      {lead.email ? (
                        <DropdownItem key="email" href={`mailto:${lead.email}`}>
                          send email
                        </DropdownItem>
                      ) : null}
                      <DropdownItem key="new" onPress={() => onStatusChange(lead.id, "new")}>
                        mark as new
                      </DropdownItem>
                      <DropdownItem key="pitched" onPress={() => onStatusChange(lead.id, "pitched")}>
                        mark as pitched
                      </DropdownItem>
                      <DropdownItem key="converted" onPress={() => onStatusChange(lead.id, "converted")}>
                        mark as converted
                      </DropdownItem>
                      <DropdownItem
                        key="delete"
                        className="text-danger"
                        color="danger"
                        onPress={() => onDeleteLead(lead.id)}
                      >
                        delete
                      </DropdownItem>
                    </DropdownMenu>
                  </Dropdown>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
