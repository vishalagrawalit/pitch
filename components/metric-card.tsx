"use client";

import { Card, CardBody } from "@heroui/react";

export function MetricCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string | number;
  helper: string;
}) {
  return (
    <Card className="glass-panel border-white/50">
      <CardBody className="gap-3 p-5">
        <p className="text-sm text-foreground-500">{label}</p>
        <p className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
          {value}
        </p>
        <p className="text-sm text-foreground-600">{helper}</p>
      </CardBody>
    </Card>
  );
}
