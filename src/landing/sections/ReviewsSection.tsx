"use client";

import { Star } from "lucide-react";

import { Card } from "@/src/landing/primitives/Card";
import { Container } from "@/src/landing/primitives/Container";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { ResolvedLandingTheme, ReviewsSection as ReviewsSectionType } from "@/src/landing/engine/types";

export function ReviewsSection({
  section,
  theme,
}: {
  section: ReviewsSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          {
            quote: "Reviews weren’t available from the source site yet, so this slot stays polished until real testimonials arrive.",
            author: "Placeholder review",
            role: "Ready for live customer proof",
          },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "Proof people feel right away"}
            body={section.body}
          />
        </SectionReveal>
        <div className="mt-8 grid gap-4 lg:grid-cols-3" style={{ gap: theme.spacing.sectionGap }}>
          {items.map((item, index) => (
            <SectionReveal
              key={`${item.author}-${index}`}
              theme={theme}
              delay={index * theme.motion.revealStagger}
            >
              <Card theme={theme} className="h-full">
                <div className="flex gap-1" style={{ color: "var(--landing-accent)" }}>
                  {Array.from({ length: Math.round(item.rating ?? 5) }).map((_, starIndex) => (
                    <Star key={starIndex} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p
                  style={{
                    color: "var(--landing-ink)",
                    fontFamily: theme.typography.displayFamily,
                    fontSize: "1.3rem",
                    lineHeight: 1.25,
                  }}
                >
                  “{item.quote}”
                </p>
                <div>
                  <p
                    style={{
                      color: "var(--landing-ink)",
                      fontFamily: theme.typography.headingFamily,
                    }}
                  >
                    {item.author}
                  </p>
                  {item.role ? (
                    <p
                      style={{
                        color: "var(--landing-ink-muted)",
                        fontFamily: theme.typography.bodyFamily,
                      }}
                    >
                      {item.role}
                    </p>
                  ) : null}
                </div>
              </Card>
            </SectionReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
