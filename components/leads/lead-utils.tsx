"use client";

import { Chip } from "@heroui/react";

export function LeadStatusChip({
  status,
}: {
  status: "new" | "pitched" | "converted";
}) {
  const config = {
    new: { color: "primary" as const, label: "new" },
    pitched: { color: "warning" as const, label: "pitched" },
    converted: { color: "success" as const, label: "converted" },
  }[status];

  return (
    <Chip color={config.color} size="sm" variant="flat">
      {config.label}
    </Chip>
  );
}
