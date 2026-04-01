"use client";

import { Chip } from "@heroui/react";
import { motion, useScroll, useTransform } from "framer-motion";

import { Card } from "@/src/landing/primitives/Card";
import { CTAButton } from "@/src/landing/primitives/CTAButton";
import { Container } from "@/src/landing/primitives/Container";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import type { LandingPageSchema, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function HeroSection({
  schema,
  theme,
}: {
  schema: LandingPageSchema;
  theme: ResolvedLandingTheme;
}) {
  const { scrollYProgress } = useScroll();
  const parallaxA = useTransform(scrollYProgress, [0, 1], [0, theme.motion.parallax * -1]);
  const parallaxB = useTransform(scrollYProgress, [0, 1], [0, theme.motion.parallax]);
  const snapshot = schema.sections.find((section) => section.type === "snapshot");
  const heroCentered = schema.hero.variant === "centered";

  return (
    <section className="relative overflow-hidden pb-16 pt-8 md:pb-24">
      <motion.div
        aria-hidden
        className="absolute -left-24 top-0 h-80 w-80 rounded-full blur-3xl"
        style={{
          y: parallaxA,
          background: "radial-gradient(circle, var(--landing-spotlight), transparent 70%)",
        }}
      />
      <motion.div
        aria-hidden
        className="absolute right-[-8rem] top-28 h-96 w-96 rounded-full blur-3xl"
        style={{
          y: parallaxB,
          background: "radial-gradient(circle, var(--landing-accent-soft), transparent 74%)",
        }}
      />

      <Container theme={theme}>
        <div
          className={`grid items-center gap-8 ${
            heroCentered ? "justify-items-center text-center" : "lg:grid-cols-[1.1fr_0.9fr]"
          }`}
          style={{ gap: theme.spacing.heroGap }}
        >
          <SectionReveal theme={theme}>
            <div className={heroCentered ? "mx-auto max-w-4xl" : "max-w-3xl"}>
              <p
                className="mb-5 uppercase tracking-[0.32em]"
                style={{
                  color: "var(--landing-accent)",
                  fontFamily: theme.typography.labelFamily,
                  fontSize: theme.typography.labelSize,
                }}
              >
                {schema.company.category || "Landing page system"}
              </p>
              <h1
                className="tracking-[-0.06em]"
                style={{
                  color: "var(--landing-ink)",
                  fontFamily: theme.typography.displayFamily,
                  fontSize: theme.typography.heroSize,
                  lineHeight: theme.typography.heroLineHeight,
                }}
              >
                {schema.hero.headline}
              </h1>
              {schema.hero.subheadline ? (
                <p
                  className={`mt-5 ${heroCentered ? "mx-auto" : ""} max-w-2xl`}
                  style={{
                    color: "var(--landing-ink-muted)",
                    fontFamily: theme.typography.bodyFamily,
                    fontSize: theme.typography.bodySize,
                    lineHeight: theme.typography.bodyLineHeight,
                  }}
                >
                  {schema.hero.subheadline}
                </p>
              ) : null}
              <div
                className={`mt-8 flex flex-wrap gap-3 ${heroCentered ? "justify-center" : ""}`}
              >
                <CTAButton theme={theme} cta={schema.hero.primaryCta} />
                <CTAButton
                  theme={theme}
                  cta={
                    schema.hero.secondaryCta
                      ? { ...schema.hero.secondaryCta, intent: "secondary" }
                      : undefined
                  }
                />
              </div>
            </div>
          </SectionReveal>

          {heroCentered ? null : (
            <SectionReveal theme={theme} delay={theme.motion.revealStagger}>
              <Card theme={theme}>
                <div className="grid gap-4">
                  <div className="flex flex-wrap gap-2">
                    <Chip
                      variant="flat"
                      style={{
                        background: "var(--landing-accent-soft)",
                        color: "var(--landing-ink)",
                      }}
                    >
                      {schema.company.name}
                    </Chip>
                    {schema.company.rating ? (
                      <Chip
                        variant="flat"
                        style={{
                          background: "color-mix(in srgb, var(--landing-spotlight) 62%, transparent)",
                          color: "var(--landing-ink)",
                        }}
                      >
                        {schema.company.rating.toFixed(1)} stars
                      </Chip>
                    ) : null}
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {(snapshot?.items.length ? snapshot.items : [
                      { label: "Designed for", value: schema.company.category || "High-intent visitors" },
                      { label: "System", value: `${theme.designPrinciple} + ${theme.motionPrinciple}` },
                    ]).slice(0, 4).map((item) => (
                      <div
                        key={item.label}
                        className="rounded-[1.25rem] border p-4"
                        style={{
                          borderColor: "var(--landing-border)",
                          background: "color-mix(in srgb, var(--landing-canvas-alt) 22%, transparent)",
                        }}
                      >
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
                          className="mt-3"
                          style={{
                            color: "var(--landing-ink)",
                            fontFamily: theme.typography.headingFamily,
                            fontSize: "1.2rem",
                            lineHeight: 1.2,
                          }}
                        >
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </SectionReveal>
          )}
        </div>
      </Container>
    </section>
  );
}
