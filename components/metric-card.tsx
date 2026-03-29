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
    <Card
      className="border border-white/60 bg-[rgba(255,255,255,0.44)] backdrop-blur-2xl"
      style={{
        boxShadow:
          "0 18px 60px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.72)",
      }}
    >
      <CardBody className="gap-3 p-5">
        <p className="text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.45)]">
          {label}
        </p>
        <p className="text-4xl font-[260] leading-none tracking-[-0.06em] text-[#0A0F1A]">
          {value}
        </p>
        <p className="text-sm leading-6 text-[rgba(10,15,26,0.62)]">{helper}</p>
      </CardBody>
    </Card>
  );
}
