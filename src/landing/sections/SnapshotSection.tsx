"use client";

import { Card } from "@/src/landing/primitives/Card";
import { Container } from "@/src/landing/primitives/Container";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { ResolvedLandingTheme, SnapshotSection as SnapshotSectionType } from "@/src/landing/engine/types";

export function SnapshotSection({
  section,
  theme,
}: {
  section: SnapshotSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          { label: "Structured data", value: "Ready" },
          { label: "React renderer", value: "Live" },
          { label: "Missing data", value: "Handled" },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "Quick snapshot"}
            body={section.body}
          />
        </SectionReveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3" style={{ gap: theme.spacing.sectionGap }}>
          {items.map((item, index) => (
            <SectionReveal
              key={item.label}
              theme={theme}
              delay={index * theme.motion.revealStagger}
            >
              <Card theme={theme}>
                <p
                  className="uppercase tracking-[0.28em]"
                  style={{
                    color: "var(--landing-accent)",
                    fontFamily: theme.typography.labelFamily,
                    fontSize: theme.typography.labelSize,
                  }}
                >
                  {item.label}
                </p>
                <p
                  style={{
                    color: "var(--landing-ink)",
                    fontFamily: theme.typography.displayFamily,
                    fontSize: "2rem",
                    lineHeight: 1,
                  }}
                >
                  {item.value}
                </p>
              </Card>
            </SectionReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
