"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

import type { ResolvedLandingTheme } from "@/src/landing/engine/types";

export function SectionReveal({
  children,
  theme,
  delay = 0,
  className,
}: {
  children: ReactNode;
  theme: ResolvedLandingTheme;
  delay?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const motionEnabled = theme.motion.enabled && !prefersReducedMotion;

  if (!motionEnabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: theme.motion.revealDistance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{
        delay,
        duration: theme.motion.revealDuration,
        ease: theme.motion.timingCurve,
      }}
    >
      {children}
    </motion.div>
  );
}
