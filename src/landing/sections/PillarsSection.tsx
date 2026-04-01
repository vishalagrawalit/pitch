"use client";

import { Container } from "@/src/landing/primitives/Container";
import { Card } from "@/src/landing/primitives/Card";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { PillarsSection as PillarsSectionType, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function PillarsSection({
  section,
  theme,
}: {
  section: PillarsSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          { title: "Clear positioning", description: "Add the strongest proof points here when source content becomes available." },
          { title: "High-intent flow", description: "Each pillar slot supports structured narrative instead of regenerated JSX." },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "Why it converts"}
            body={section.body}
          />
        </SectionReveal>
        <div className="mt-8 grid gap-4 lg:grid-cols-3" style={{ gap: theme.spacing.sectionGap }}>
          {items.map((item, index) => (
            <SectionReveal
              key={item.title}
              theme={theme}
              delay={index * theme.motion.revealStagger}
            >
              <Card theme={theme} className="h-full">
                <p
                  className="uppercase tracking-[0.28em]"
                  style={{
                    color: "var(--landing-accent)",
                    fontFamily: theme.typography.labelFamily,
                    fontSize: theme.typography.labelSize,
                  }}
                >
                  Pillar {index + 1}
                </p>
                <h3
                  style={{
                    color: "var(--landing-ink)",
                    fontFamily: theme.typography.headingFamily,
                    fontSize: "1.25rem",
                    lineHeight: 1.15,
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    color: "var(--landing-ink-muted)",
                    fontFamily: theme.typography.bodyFamily,
                    fontSize: theme.typography.bodySize,
                    lineHeight: theme.typography.bodyLineHeight,
                  }}
                >
                  {item.description}
                </p>
              </Card>
            </SectionReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
