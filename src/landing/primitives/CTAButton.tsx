"use client";

import { Button } from "@heroui/react";
import { ArrowRight } from "lucide-react";

import type { CTA, ResolvedLandingTheme } from "@/src/landing/engine/types";

function getIntentStyles(intent: CTA["intent"]) {
  if (intent === "secondary") {
    return {
      background: "transparent",
      color: "var(--landing-ink)",
      borderColor: "var(--landing-border)",
    };
  }

  if (intent === "ghost") {
    return {
      background: "transparent",
      color: "var(--landing-ink)",
      borderColor: "transparent",
    };
  }

  return {
    background: "var(--landing-accent)",
    color: "var(--landing-accent-foreground)",
    borderColor: "transparent",
  };
}

export function CTAButton({
  theme,
  cta,
}: {
  theme: ResolvedLandingTheme;
  cta?: CTA;
}) {
  if (!cta) return null;

  const tone = getIntentStyles(cta.intent);

  return (
    <Button
      as="a"
      href={cta.target}
      radius={theme.layout.radius === "sharp" ? "sm" : theme.layout.radius === "soft" ? "lg" : "full"}
      className="border px-6 font-medium transition-transform"
      style={{
        ...tone,
        fontFamily: theme.typography.bodyFamily,
        transform: "translateZ(0)",
      }}
      endContent={<ArrowRight className="h-4 w-4" />}
    >
      {cta.label}
    </Button>
  );
}
