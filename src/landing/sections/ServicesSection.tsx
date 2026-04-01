"use client";

import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { Card } from "@/src/landing/primitives/Card";
import { Container } from "@/src/landing/primitives/Container";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { ResolvedLandingTheme, ServicesSection as ServicesSectionType } from "@/src/landing/engine/types";

export function ServicesSection({
  section,
  theme,
}: {
  section: ServicesSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          {
            name: "Signature offer",
            description: "A focused service card is ready here as soon as the source site gives us clearer detail.",
            highlight: "Details coming soon",
          },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "What you can book"}
            body={section.body}
          />
        </SectionReveal>
        <div
          className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          style={{ gap: theme.spacing.sectionGap }}
        >
          {items.map((item, index) => (
            <SectionReveal
              key={item.name}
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
                  {item.highlight || `Service ${index + 1}`}
                </p>
                <h3
                  style={{
                    color: "var(--landing-ink)",
                    fontFamily: theme.typography.headingFamily,
                    fontSize: "1.4rem",
                    lineHeight: 1.15,
                  }}
                >
                  {item.name}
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
