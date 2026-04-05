"use client";

import type { ReactNode } from "react";
import { Link as HeroLink } from "@heroui/react";
import { Globe, Map, MapPin, Clock3 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { PitchCardIconActions, PitchCardPrimaryActions } from "@/components/ui/pitch-card-actions";
import { PitchButton } from "@/components/ui/button";
import { PitchStatusBadge } from "@/components/ui/pitch-status-badge";
import { ShowcaseCard, ShowcaseCardBody } from "@/components/ui/showcase-card";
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
  mapsHref?: string | null;
  createPitchHref?: string;
  openHref?: string;
  viewHref?: string;
  websiteHref?: string | null;
  onStatusChange?: ((leadId: string, status: "converted") => void) | null;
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
  mapsHref,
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
    <ShowcaseCard className={cn("h-full", className)}>
      <ShowcaseCardBody className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-start gap-3">
              {leadingSlot ? <div className="pt-1">{leadingSlot}</div> : null}
              <div className="min-w-0">
                {statusSlot ?? (status ? <PitchStatusBadge status={status} className="px-2.5 py-0 text-[0.72rem]" /> : null)}
                <p className="mt-2 line-clamp-2 text-[1.15rem] font-semibold leading-[1.05] tracking-[-0.04em] text-[#0A0F1A]">
                  {companyName}
                </p>
              </div>
            </div>
          </div>

          <PitchCardIconActions
            websiteHref={resolvedWebsiteHref}
            onAdvanceStatus={onAdvanceStatus}
            onDelete={onDelete}
          />
        </div>

        <div className="space-y-1.5 text-sm text-[rgba(10,15,26,0.58)]">
          {resolvedLocation ? (
            <div className="flex items-center gap-2.5">
              <MapPin className="h-[1.05rem] w-[1.05rem] shrink-0 text-[rgba(10,15,26,0.34)]" />
              {mapsHref ? (
                <HeroLink
                  href={mapsHref}
                  isExternal
                  size="sm"
                  className="truncate text-[rgba(10,15,26,0.62)] hover:text-[#0A0F1A]"
                >
                  {resolvedLocation}
                </HeroLink>
              ) : (
                <span className="truncate">{resolvedLocation}</span>
              )}
            </div>
          ) : null}
          <div className="flex items-center gap-2.5">
            <Globe className="h-[1.05rem] w-[1.05rem] shrink-0 text-[rgba(10,15,26,0.34)]" />
            {resolvedWebsiteHref ? (
              <HeroLink
                href={resolvedWebsiteHref}
                isExternal
                size="sm"
                className="truncate text-[rgba(10,15,26,0.62)] hover:text-[#0A0F1A]"
              >
                {websiteHost}
              </HeroLink>
            ) : (
              <span className="truncate">{websiteHost}</span>
            )}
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

        <div className="mt-auto flex items-center gap-2 pt-3">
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
          {mapsHref ? (
            <PitchButton
              as="a"
              href={mapsHref}
              target="_blank"
              rel="noreferrer"
              isIconOnly
              size="sm"
              variant="light"
              className="shrink-0"
            >
              <Map className="h-4 w-4" />
            </PitchButton>
          ) : null}
        </div>
      </ShowcaseCardBody>
    </ShowcaseCard>
  );
}
