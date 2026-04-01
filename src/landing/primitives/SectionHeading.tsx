"use client";

import type { ResolvedLandingTheme } from "@/src/landing/engine/types";

export function SectionHeading({
  theme,
  eyebrow,
  title,
  body,
  align = "left",
}: {
  theme: ResolvedLandingTheme;
  eyebrow?: string;
  title?: string;
  body?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      {eyebrow ? (
        <p
          className="mb-4 uppercase tracking-[0.32em]"
          style={{
            color: "var(--landing-accent)",
            fontFamily: theme.typography.labelFamily,
            fontSize: theme.typography.labelSize,
          }}
        >
          {eyebrow}
        </p>
      ) : null}
      {title ? (
        <h2
          className="tracking-[-0.05em]"
          style={{
            color: "var(--landing-ink)",
            fontFamily: theme.typography.displayFamily,
            fontSize: theme.typography.sectionTitleSize,
            lineHeight: theme.typography.sectionLineHeight,
          }}
        >
          {title}
        </h2>
      ) : null}
      {body ? (
        <p
          className="mt-4 max-w-2xl"
          style={{
            color: "var(--landing-ink-muted)",
            fontFamily: theme.typography.bodyFamily,
            fontSize: theme.typography.bodySize,
            lineHeight: theme.typography.bodyLineHeight,
            marginInline: align === "center" ? "auto" : undefined,
          }}
        >
          {body}
        </p>
      ) : null}
    </div>
  );
}
