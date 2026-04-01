"use client";

import { Accordion, AccordionItem } from "@heroui/react";

import { Container } from "@/src/landing/primitives/Container";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { FAQSection as FAQSectionType, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function FAQSection({
  section,
  theme,
}: {
  section: FAQSectionType;
  theme: ResolvedLandingTheme;
}) {
  const items =
    section.items.length > 0
      ? section.items
      : [
          {
            question: "Can this section render without FAQ data?",
            answer: "Yep. The schema keeps the slot stable and the renderer shows a graceful placeholder instead of crashing.",
          },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "Questions people ask before they click"}
            body={section.body}
          />
        </SectionReveal>
        <SectionReveal theme={theme} delay={theme.motion.revealStagger}>
          <Accordion
            className="mt-8"
            itemClasses={{
              base: "border-b",
              title: "text-left font-medium",
              content: "pb-6 pt-2 text-base leading-7",
            }}
          >
            {items.map((item, index) => (
              <AccordionItem
                key={`${section.id}-${index}`}
                aria-label={item.question}
                title={item.question}
              >
                <p
                  style={{
                    color: "var(--landing-ink-muted)",
                    fontFamily: theme.typography.bodyFamily,
                  }}
                >
                  {item.answer}
                </p>
              </AccordionItem>
            ))}
          </Accordion>
        </SectionReveal>
      </Container>
    </section>
  );
}
