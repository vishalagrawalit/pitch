"use client";

import { Checkbox, Chip, Link as HeroLink, Tooltip } from "@heroui/react";
import {
  Bookmark,
  Check,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Map,
  Phone,
  Plus,
  Star,
} from "lucide-react";

import { PitchButton } from "@/components/ui/button";
import { PitchTextAreaField } from "@/components/ui/fields";
import { ShowcaseCard, ShowcaseCardBody } from "@/components/ui/showcase-card";
import type { SerpAPILead } from "@/lib/leads";

interface LeadCardProps {
  lead: SerpAPILead;
  isSaved?: boolean;
  isSelectable?: boolean;
  isSelected?: boolean;
  onSelect?: (selected: boolean) => void;
  onSave?: () => void;
  onCreatePitch?: () => void;
  notes?: string;
  onNotesChange?: (value: string) => void;
  isSaving?: boolean;
  isCreatingPitch?: boolean;
}

export function LeadCard({
  lead,
  isSaved = false,
  isSelectable = false,
  isSelected = false,
  onSelect,
  onSave,
  onCreatePitch,
  notes = "",
  onNotesChange,
  isSaving = false,
  isCreatingPitch = false,
}: LeadCardProps) {
  const hasWebsite = Boolean(lead.website_url);
  const mapsContext = lead.maps_context ?? {
    bio: null,
    details: [],
    reviews: [],
    google_maps_url: lead.google_maps_url,
    source_text: "",
  };

  return (
    <ShowcaseCard className="h-full">
      <ShowcaseCardBody className="h-full gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {isSelectable ? (
              <Checkbox
                isSelected={isSelected}
                onValueChange={onSelect}
                aria-label={`select ${lead.business_name}`}
              />
            ) : null}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold leading-tight">
                  {lead.business_name}
                </h3>
                {isSaved ? (
                  <Chip color="success" size="sm" startContent={<Check className="h-3.5 w-3.5" />} variant="flat">
                    saved
                  </Chip>
                ) : null}
              </div>
            </div>
          </div>

          {lead.rating ? (
            <Chip
              size="sm"
              variant="flat"
              startContent={<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
            >
              {lead.rating.toFixed(1)}
            </Chip>
          ) : null}
        </div>

        <div className="space-y-1.5 text-sm text-foreground-600">
          {lead.website_url ? (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-foreground-400" />
              <HeroLink href={lead.website_url} isExternal size="sm">
                {lead.website_url.replace(/^https?:\/\//, "").split("/")[0]}
              </HeroLink>
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-50/80 px-3 py-2 text-amber-900">
              no website found. we’ll use google maps details + your notes to build the pitch.
            </div>
          )}
          {lead.email ? (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-foreground-400" />
              <span>{lead.email}</span>
            </div>
          ) : null}
          {lead.phone ? (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-foreground-400" />
              <span>{lead.phone}</span>
            </div>
          ) : null}
          {lead.address || lead.city ? (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-foreground-400" />
              <span>{lead.city || lead.address}</span>
            </div>
          ) : null}
        </div>

        {!hasWebsite ? (
          <div className="space-y-3 rounded-[20px] border border-white/60 bg-white/55 p-3.5">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">google maps snapshot</p>
              <p className="mt-1.5 text-sm text-foreground-700">
                {mapsContext.bio ||
                  "we’ll use the business category, address, phone, reviews, and maps details as the base context."}
              </p>
              {mapsContext.reviews.length ? (
                <div className="mt-3 space-y-2">
                  {mapsContext.reviews.slice(0, 2).map((review, index) => (
                    <p key={`${lead.business_name}-review-${index}`} className="text-sm text-foreground-600">
                      &ldquo;{review}&rdquo;
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
            <PitchTextAreaField
              label="extra details for ai"
              placeholder="add anything useful here: services, vibe, pricing hints, what they’re known for, anything you noticed on maps or instagram..."
              minRows={3}
              value={notes}
              onValueChange={onNotesChange}
            />
          </div>
        ) : null}

        <div className="mt-auto flex items-center gap-2">
          {onSave ? (
            <Tooltip
              content={isSaved ? "saved" : "save lead"}
              delay={100}
              classNames={{
                content:
                  "rounded-full border border-[rgba(10,15,26,0.08)] bg-white px-3 py-1.5 text-[0.76rem] text-[rgba(10,15,26,0.72)] shadow-[0_10px_24px_rgba(148,163,184,0.12)]",
              }}
            >
              <PitchButton
                isIconOnly
                color={isSaved ? "success" : "primary"}
                variant="flat"
                size="sm"
                radius="full"
                onPress={onSave}
                isDisabled={isSaving || isSaved}
                className="shrink-0 text-white"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isSaved ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </PitchButton>
            </Tooltip>
          ) : (
            <div />
          )}

          {onCreatePitch ? (
            <PitchButton
              color="secondary"
              variant="flat"
              size="sm"
              radius="full"
              onPress={onCreatePitch}
              isDisabled={isCreatingPitch}
              className="flex-1"
              startContent={isCreatingPitch ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            >
              {hasWebsite ? "create pitch" : "create from maps"}
            </PitchButton>
          ) : null}

          {lead.google_maps_url ? (
            <Tooltip
              content="open maps"
              delay={100}
              classNames={{
                content:
                  "rounded-full border border-[rgba(10,15,26,0.08)] bg-white px-3 py-1.5 text-[0.76rem] text-[rgba(10,15,26,0.72)] shadow-[0_10px_24px_rgba(148,163,184,0.12)]",
              }}
            >
              <PitchButton
                as="a"
                href={lead.google_maps_url}
                target="_blank"
                rel="noreferrer"
                isIconOnly
                size="sm"
                radius="full"
                variant="light"
                className="shrink-0"
              >
                <Map className="h-4 w-4" />
              </PitchButton>
            </Tooltip>
          ) : null}
        </div>
      </ShowcaseCardBody>
    </ShowcaseCard>
  );
}
