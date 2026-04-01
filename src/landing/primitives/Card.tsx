"use client";

import type { ReactNode } from "react";
import { Card as HeroCard, CardBody } from "@heroui/react";
import { motion } from "framer-motion";

import type { ResolvedLandingTheme } from "@/src/landing/engine/types";

const MotionCard = motion.create(HeroCard);

function radiusValue(radius: ResolvedLandingTheme["layout"]["radius"]) {
  if (radius === "sharp") return "1rem";
  if (radius === "soft") return "1.5rem";
  return "2rem";
}

export function Card({
  theme,
  children,
  className = "",
}: {
  theme: ResolvedLandingTheme;
  children: ReactNode;
  className?: string;
}) {
  const Component = theme.motion.enabled ? MotionCard : HeroCard;

  return (
    <Component
      className={className}
      whileHover={
        theme.motion.enabled
          ? { y: -theme.motion.hoverLift, transition: { duration: 0.2 } }
          : undefined
      }
      style={{
        background:
          theme.effects.surface === "glassmorphism"
            ? "color-mix(in srgb, var(--landing-surface) 78%, transparent)"
            : "var(--landing-surface)",
        border: "1px solid var(--landing-border)",
        borderRadius: radiusValue(theme.layout.radius),
        backdropFilter:
          theme.effects.surface === "glassmorphism"
            ? `blur(${theme.effects.backdropBlur}px)`
            : undefined,
        boxShadow:
          theme.effects.glow === "none"
            ? "0 18px 50px rgba(15, 23, 42, 0.06)"
            : "0 20px 70px rgba(15, 23, 42, 0.12)",
      }}
    >
      <CardBody
        className="gap-4"
        style={{
          padding: theme.spacing.cardPadding,
        }}
      >
        {children}
      </CardBody>
    </Component>
  );
}
