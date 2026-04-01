"use client";

import type { ReactNode } from "react";

import type { ResolvedLandingTheme } from "@/src/landing/engine/types";

export function Container({
  children,
  theme,
  className = "",
}: {
  children: ReactNode;
  theme: ResolvedLandingTheme;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto w-full ${className}`}
      style={{
        maxWidth: theme.layout.containerWidth,
        paddingInline: theme.spacing.shellPadding,
      }}
    >
      {children}
    </div>
  );
}
