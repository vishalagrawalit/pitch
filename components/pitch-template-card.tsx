"use client";

import { Card, CardBody, Chip } from "@heroui/react";

import { cn } from "@/lib/utils";

export function PitchTemplateCard({
  active,
  recommended,
  name,
  description,
  audience,
  mood,
  headingFontLabel,
  bodyFontLabel,
  previewGradient,
  onPress,
}: {
  active: boolean;
  recommended?: boolean;
  name: string;
  description: string;
  audience: string;
  mood: string;
  headingFontLabel: string;
  bodyFontLabel: string;
  previewGradient: string;
  onPress: () => void;
}) {
  return (
    <button type="button" onClick={onPress} className="text-left">
      <Card
        className={cn(
          "glass-panel overflow-hidden border-white/50 transition-all duration-200 hover:-translate-y-1",
          active && "ring-2 ring-primary shadow-lg shadow-primary/20",
        )}
      >
        <div className={cn("relative h-40 overflow-hidden p-5 text-white", previewGradient)}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_28%)]" />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between">
              <Chip className="bg-white/15 text-white" size="sm" variant="flat">
                {mood}
              </Chip>
              {recommended ? (
                <Chip color="secondary" size="sm" variant="flat">
                  ai pick
                </Chip>
              ) : null}
            </div>

            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-white/75">heading font</p>
              <p className="mt-1 text-xl font-semibold">{headingFontLabel}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.25em] text-white/75">body font</p>
              <p className="mt-1 text-sm text-white/85">{bodyFontLabel}</p>
            </div>
          </div>
        </div>

        <CardBody className="gap-3 p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
              {name}
            </h3>
            {active ? (
              <Chip color="primary" size="sm" variant="flat">
                selected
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
