"use client";

import { Card, CardBody, Chip } from "@heroui/react";

import { cn } from "@/lib/utils";

export function PitchTemplateCard({
  active,
  recommended,
  name,
  description,
  audience,
  onPress,
}: {
  active: boolean;
  recommended?: boolean;
  name: string;
  description: string;
  audience: string;
  onPress: () => void;
}) {
  return (
    <button type="button" onClick={onPress} className="text-left">
      <Card
        className={cn(
          "glass-panel overflow-hidden border-white/50 transition-transform hover:-translate-y-1",
          active && "ring-2 ring-primary",
        )}
      >
        <div className="h-32 bg-[radial-gradient(circle_at_top_left,_rgba(124,58,237,0.85),_transparent_35%),linear-gradient(135deg,_#140c28_0%,_#2a1752_50%,_#f97316_100%)]" />
        <CardBody className="gap-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
              {name}
            </h3>
            {recommended ? (
              <Chip color="secondary" size="sm" variant="flat">
                ai pick
              </Chip>
            ) : null}
          </div>
          <p className="text-sm text-foreground-600">{description}</p>
          <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">{audience}</p>
        </CardBody>
      </Card>
    </button>
  );
}
