"use client";

import { Checkbox, Chip, Link as HeroLink } from "@heroui/react";
import {
  Bookmark,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Star,
} from "lucide-react";

import { PitchButton } from "@/components/ui/button";
import { PitchTextAreaField } from "@/components/ui/fields";
import { ShowcaseCard, ShowcaseCardBody, ShowcaseCardMedia } from "@/components/ui/showcase-card";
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
      <ShowcaseCardMedia />
      <ShowcaseCardBody className="h-full">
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
                <h3 className="text-lg font-semibold">
                  {lead.business_name}
                </h3>
                {isSaved ? (
                  <Chip color="success" size="sm" startContent={<Check className="h-3.5 w-3.5" />} variant="flat">
                    saved
                  </Chip>
                ) : null}
              </div>
              {lead.category ? (
                <Chip size="sm" variant="bordered" className="mt-2">
                  {lead.category}
                </Chip>
              ) : null}
            </div>
          </div>

          {lead.rating ? (
            <Chip size="sm" variant="flat" startContent={<Star className="h-3.5 w-3.5" />}>
              {lead.rating.toFixed(1)}
            </Chip>
          ) : null}
        </div>

        <div className="space-y-2 text-sm text-foreground-600">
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
          <div className="space-y-3 rounded-[22px] border border-white/60 bg-white/55 p-4">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">google maps snapshot</p>
              <p className="mt-2 text-sm text-foreground-700">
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
              minRows={4}
              value={notes}
              onValueChange={onNotesChange}
            />
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap gap-2">
          {!isSaved && onSave ? (
            <PitchButton
              color="primary"
              variant="flat"
              size="sm"
              radius="full"
              onPress={onSave}
              isDisabled={isSaving}
              startContent={isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className="h-4 w-4" />}
            >
              save
            </PitchButton>
          ) : null}

          {onCreatePitch ? (
            <PitchButton
              color="secondary"
              variant="flat"
              size="sm"
              radius="full"
              onPress={onCreatePitch}
              isDisabled={isCreatingPitch}
              startContent={isCreatingPitch ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            >
              {hasWebsite ? "create pitch" : "create from maps"}
            </PitchButton>
          ) : null}

          {lead.google_maps_url ? (
            <PitchButton
              as="a"
              href={lead.google_maps_url}
              target="_blank"
              rel="noreferrer"
              size="sm"
              radius="full"
              variant="light"
              startContent={<ExternalLink className="h-4 w-4" />}
            >
              maps
            </PitchButton>
          ) : null}
        </div>
      </ShowcaseCardBody>
    </ShowcaseCard>
  );
}
