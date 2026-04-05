"use client";

import Link from "next/link";
import { BadgeCheck, ExternalLink, Trash2 } from "lucide-react";
import { Tooltip } from "@heroui/react";

import { PitchButton } from "@/components/ui/button";

type PitchCardActionsProps = {
  canCreatePitch: boolean;
  isLeadReadyForPreview: boolean;
  createPitchHref?: string;
  openHref?: string;
  viewHref?: string;
  websiteHref?: string | null;
  onAdvanceStatus?: (() => void) | null;
  onDelete?: (() => void) | null;
};

export function PitchCardPrimaryActions({
  canCreatePitch,
  isLeadReadyForPreview,
  createPitchHref,
  openHref,
  viewHref,
}: PitchCardActionsProps) {
  const hasPrimaryActions =
    (canCreatePitch && Boolean(createPitchHref)) ||
    (isLeadReadyForPreview && Boolean(openHref || viewHref));

  if (!hasPrimaryActions) {
    return null;
  }

  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {canCreatePitch && createPitchHref ? (
        <PitchButton as={Link} href={createPitchHref} size="sm" className="min-w-[5.75rem] flex-1">
          create pitch
        </PitchButton>
      ) : null}
      {isLeadReadyForPreview && openHref ? (
        <PitchButton as={Link} href={openHref} size="sm" className="min-w-[5.75rem] flex-1">
          open
        </PitchButton>
      ) : null}
      {isLeadReadyForPreview && viewHref ? (
        <PitchButton as={Link} href={viewHref} size="sm" variant="light" className="min-w-[5.75rem] flex-1">
          view
        </PitchButton>
      ) : null}
    </div>
  );
}

export function PitchCardIconActions({
  websiteHref,
  onAdvanceStatus,
  onDelete,
}: Pick<PitchCardActionsProps, "websiteHref" | "onAdvanceStatus" | "onDelete">) {
  const hasIconActions = Boolean(websiteHref || onAdvanceStatus || onDelete);

  if (!hasIconActions) {
    return null;
  }

  const tooltipClassName =
    "rounded-full border border-[rgba(10,15,26,0.08)] bg-white px-3 py-1.5 text-[0.76rem] text-[rgba(10,15,26,0.72)] shadow-[0_10px_24px_rgba(148,163,184,0.12)]";

  return (
    <div className="flex items-center gap-2">
      {websiteHref ? (
        <Tooltip
          content="visit website"
          radius="lg"
          delay={100}
          classNames={{ content: tooltipClassName }}
        >
          <PitchButton
            as="a"
            href={websiteHref}
            target="_blank"
            rel="noreferrer"
            isIconOnly
            radius="full"
            variant="light"
            className="shrink-0"
          >
            <ExternalLink className="h-4 w-4" />
          </PitchButton>
        </Tooltip>
      ) : null}

      {onAdvanceStatus ? (
        <Tooltip
          content="mark as converted"
          radius="lg"
          delay={100}
          classNames={{ content: tooltipClassName }}
        >
          <PitchButton
            isIconOnly
            radius="full"
            variant="light"
            className="shrink-0"
            onPress={onAdvanceStatus}
          >
            <BadgeCheck className="h-4 w-4" />
          </PitchButton>
        </Tooltip>
      ) : null}

      {onDelete ? (
        <Tooltip
          content="delete lead"
          radius="lg"
          delay={100}
          classNames={{ content: tooltipClassName }}
        >
          <PitchButton
            isIconOnly
            radius="full"
            variant="light"
            className="shrink-0"
            onPress={onDelete}
          >
            <Trash2 className="h-4 w-4" />
          </PitchButton>
        </Tooltip>
      ) : null}
    </div>
  );
}
