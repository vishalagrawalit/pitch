"use client";

import { Container } from "@/src/landing/primitives/Container";
import { Card } from "@/src/landing/primitives/Card";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { HoursSection as HoursSectionType, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function HoursSection({
  section,
  theme,
}: {
  section: HoursSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          { day: "Mon to Fri", hours: "Hours available on request" },
          { day: "Weekends", hours: "Limited availability" },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "Hours and availability"}
            body={section.body}
          />
        </SectionReveal>
        <SectionReveal theme={theme} delay={theme.motion.revealStagger}>
          <Card theme={theme} className="mt-8">
            <div className="grid gap-4">
              {items.map((item) => (
                <div
                  key={item.day}
                  className="flex flex-col justify-between gap-2 border-b pb-4 md:flex-row md:items-center last:border-b-0 last:pb-0"
                  style={{ borderColor: "var(--landing-border)" }}
                >
                  <p
                    style={{
                      color: "var(--landing-ink)",
                      fontFamily: theme.typography.headingFamily,
                    }}
                  >
                    {item.day}
                  </p>
                  <p
                    style={{
                      color: "var(--landing-ink-muted)",
                      fontFamily: theme.typography.bodyFamily,
                    }}
                  >
                    {item.hours}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </SectionReveal>
      </Container>
    </section>
  );
}
