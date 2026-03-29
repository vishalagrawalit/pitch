"use client";

import { Chip } from "@heroui/react";

import { cn } from "@/lib/utils";

type PitchStatus =
  | "draft"
  | "sent"
  | "feedback_received"
  | "new"
  | "draft"
  | "pitched"
  | "converted"
  | string;

const statusCopy: Record<string, string> = {
  draft: "draft",
  sent: "sent",
  feedback_received: "feedback received",
  new: "new",
  draft: "draft",
  pitched: "pitched",
  converted: "converted",
};

const statusClasses: Record<string, string> = {
  draft: "border-[#4DA6FF]/10 bg-[#4DA6FF]/12 text-[rgba(10,15,26,0.78)]",
  sent: "border-emerald-200 bg-emerald-50 text-emerald-800",
  feedback_received: "border-amber-200 bg-amber-50 text-amber-800",
  new: "border-[#4DA6FF]/10 bg-[#4DA6FF]/12 text-[rgba(10,15,26,0.78)]",
  draft: "border-violet-200 bg-violet-50 text-violet-800",
  pitched: "border-amber-200 bg-amber-50 text-amber-800",
  converted: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

export function PitchStatusBadge({
  status,
  className,
}: {
  status: PitchStatus;
  className?: string;
}) {
  return (
    <Chip
      size="sm"
      variant="flat"
      className={cn(
        "rounded-full border px-2 text-[0.95rem] capitalize",
        statusClasses[status] ?? "border-slate-200 bg-slate-100 text-slate-700",
        className,
      )}
    >
      {statusCopy[status] ?? status.replaceAll("_", " ")}
    </Chip>
  );
}
