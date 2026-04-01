"use client";

import { Mail, MapPin, Phone } from "lucide-react";

import { Card } from "@/src/landing/primitives/Card";
import { CTAButton } from "@/src/landing/primitives/CTAButton";
import { Container } from "@/src/landing/primitives/Container";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { ContactSection as ContactSectionType, ResolvedLandingTheme } from "@/src/landing/engine/types";

const fieldIcons = {
  Address: MapPin,
  Phone,
  Email: Mail,
};

export function ContactSection({
  section,
  theme,
}: {
  section: ContactSectionType;
  theme: ResolvedLandingTheme;
}) {
  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <Card theme={theme}>
            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
              <div>
                <SectionHeading
                  theme={theme}
                  eyebrow={section.eyebrow}
                  title={section.headline || "Let’s map the next step"}
                  body={section.body}
                />
                <div className="mt-6 flex flex-wrap gap-3">
                  <CTAButton theme={theme} cta={section.primaryCta} />
                  <CTAButton
                    theme={theme}
                    cta={
                      section.secondaryCta
                        ? { ...section.secondaryCta, intent: "secondary" }
                        : undefined
                    }
                  />
                </div>
              </div>
              <div className="grid gap-3">
                {(section.fields?.length ? section.fields : [
                  { label: "Address", value: "Address coming soon" },
                  { label: "Phone", value: "Phone coming soon" },
                ]).map((field) => {
                  const Icon = fieldIcons[field.label as keyof typeof fieldIcons] ?? Mail;

                  return (
                    <div
                      key={field.label}
                      className="flex items-start gap-3 rounded-[1.2rem] border p-4"
                      style={{
                        borderColor: "var(--landing-border)",
                        background: "color-mix(in srgb, var(--landing-canvas-alt) 20%, transparent)",
                      }}
                    >
                      <div
                        className="rounded-full p-2"
                        style={{ background: "var(--landing-accent-soft)", color: "var(--landing-accent)" }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p
                          className="uppercase tracking-[0.28em]"
                          style={{
                            color: "var(--landing-accent)",
                            fontFamily: theme.typography.labelFamily,
                            fontSize: theme.typography.labelSize,
                          }}
                        >
                          {field.label}
                        </p>
                        <p
                          className="mt-2"
                          style={{
                            color: "var(--landing-ink)",
                            fontFamily: theme.typography.bodyFamily,
                          }}
                        >
                          {field.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </SectionReveal>
      </Container>
    </section>
  );
}
