"use client";

import type { ReactNode } from "react";
import { Globe, MapPin, Clock3 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { PitchCardIconActions, PitchCardPrimaryActions } from "@/components/ui/pitch-card-actions";
import { PitchStatusBadge } from "@/components/ui/pitch-status-badge";
import { ShowcaseCard, ShowcaseCardBody, ShowcaseCardMedia } from "@/components/ui/showcase-card";
import type { SavedLead } from "@/lib/leads";
import { cn } from "@/lib/utils";

function splitClientName(value: string) {
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return {
    companyName: parts[0] ?? value,
    location: parts.slice(1).join(", "),
  };
}

function getWebsiteHost(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0] ?? value;
  }
}

function getWebsiteHref(value: string) {
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

type PitchCardProps = {
  leadId?: string;
  clientName: string;
  originalUrl: string;
  status?: string;
  updatedAt: string;
  locationText?: string | null;
  createPitchHref?: string;
  openHref?: string;
  viewHref?: string;
  websiteHref?: string | null;
  onStatusChange?: ((leadId: string, status: SavedLead["status"]) => void) | null;
  onDelete?: (() => void) | null;
  leadingSlot?: ReactNode;
  statusSlot?: ReactNode;
  metaSlot?: ReactNode;
  className?: string;
};

export function PitchCard({
  leadId,
  clientName,
  originalUrl,
  status,
  updatedAt,
  locationText,
  createPitchHref,
  openHref,
  viewHref,
  websiteHref,
  onStatusChange,
  onDelete,
  leadingSlot,
  statusSlot,
  metaSlot,
  className,
}: PitchCardProps) {
  const { companyName, location } = splitClientName(clientName);
  const websiteHost = getWebsiteHost(originalUrl);
  const resolvedWebsiteHref = websiteHref ?? getWebsiteHref(originalUrl);
  const resolvedLocation = locationText ?? location;
  const isLeadReadyForPreview = status === "pitched" || status === "converted";
  const canCreatePitch = status === "new" || status === "draft";
  const onAdvanceStatus =
    leadId && status === "pitched" && onStatusChange
      ? () => onStatusChange(leadId, "converted")
      : null;

  return (
    <ShowcaseCard className={cn("h-full min-h-[22.75rem] overflow-visible", className)}>
      <ShowcaseCardMedia className="h-36 sm:h-40" />
      <ShowcaseCardBody className="flex h-full flex-col gap-3 p-4">
        <div className="grid min-h-[12.5rem] grid-cols-[minmax(0,1fr)_auto] gap-5">
          <div className="flex min-w-0 flex-col">
            <div className="flex min-w-0 items-start gap-3">
              {leadingSlot ? <div className="pt-1">{leadingSlot}</div> : null}
              <div className="min-h-[4.25rem] min-w-0 space-y-2">
                {statusSlot ?? (status ? <PitchStatusBadge status={status} className="px-2.5 py-0 text-[0.72rem]" /> : null)}
                <p className="line-clamp-2 max-w-[14ch] text-[1.6rem] font-semibold leading-[1.02] tracking-[-0.05em] text-[#0A0F1A]">
                  {companyName}
                </p>
                {resolvedLocation ? (
                  <div className="flex items-center gap-2.5 text-[0.86rem] text-[rgba(10,15,26,0.56)]">
                    <MapPin className="h-[1.05rem] w-[1.05rem] shrink-0 text-[rgba(10,15,26,0.34)]" />
                    <span className="truncate">{resolvedLocation}</span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-5 min-h-[4.5rem] space-y-2 text-[0.86rem] text-[rgba(10,15,26,0.58)]">
              <div className="flex items-center gap-2.5">
                <Globe className="h-[1.05rem] w-[1.05rem] shrink-0 text-[rgba(10,15,26,0.34)]" />
                <span className="truncate">{websiteHost}</span>
              </div>
              {metaSlot ? (
                metaSlot
              ) : (
                <div className="flex items-center gap-2.5">
                  <Clock3 className="h-[1.05rem] w-[1.05rem] shrink-0 text-[rgba(10,15,26,0.34)]" />
                  <span className="truncate">updated {formatDistanceToNow(new Date(updatedAt), { addSuffix: true })}</span>
                </div>
              )}
            </div>

            <div className="mt-auto pt-4">
              <PitchCardPrimaryActions
                canCreatePitch={canCreatePitch}
                isLeadReadyForPreview={isLeadReadyForPreview}
                createPitchHref={createPitchHref}
                openHref={openHref}
                viewHref={viewHref}
                websiteHref={undefined}
                onAdvanceStatus={null}
                onDelete={null}
              />
            </div>
          </div>

          <div className="flex h-full items-start justify-end">
            <PitchCardIconActions
              websiteHref={resolvedWebsiteHref}
              onAdvanceStatus={onAdvanceStatus}
              onDelete={onDelete}
            />
          </div>
        </div>
      </ShowcaseCardBody>
    </ShowcaseCard>
  );
}
