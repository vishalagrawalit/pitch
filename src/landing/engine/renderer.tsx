"use client";

import type { CSSProperties, ReactNode } from "react";
import { Link } from "@heroui/react";
import { AlertTriangle } from "lucide-react";

import { FooterSection } from "@/src/landing/sections/FooterSection";
import { HeroSection } from "@/src/landing/sections/HeroSection";
import { ServicesSection } from "@/src/landing/sections/ServicesSection";
import { PillarsSection } from "@/src/landing/sections/PillarsSection";
import { FAQSection } from "@/src/landing/sections/FAQSection";
import { ReviewsSection } from "@/src/landing/sections/ReviewsSection";
import { HoursSection } from "@/src/landing/sections/HoursSection";
import { SnapshotSection } from "@/src/landing/sections/SnapshotSection";
import { ContactSection } from "@/src/landing/sections/ContactSection";
import { GallerySection } from "@/src/landing/sections/GallerySection";
import { Container } from "@/src/landing/primitives/Container";
import { Card } from "@/src/landing/primitives/Card";
import { normalizeSchema } from "@/src/landing/engine/schema";
import type {
  ContactSection as ContactSectionType,
  FAQSection as FAQSectionType,
  GallerySection as GallerySectionType,
  HoursSection as HoursSectionType,
  LandingPageSchema,
  PillarsSection as PillarsSectionType,
  ResolvedLandingTheme,
  ReviewsSection as ReviewsSectionType,
  Section,
  ServicesSection as ServicesSectionType,
  SnapshotSection as SnapshotSectionType,
} from "@/src/landing/engine/types";
import { landingThemePresets } from "@/src/landing/themes/presets";
import { resolveLandingTheme } from "@/src/landing/themes/resolve-theme";

function buildRootVars(theme: ResolvedLandingTheme): CSSProperties {
  const colors = theme.colors ?? landingThemePresets.startupPitch.colors;
  return {
    "--landing-canvas": colors.canvas,
    "--landing-canvas-alt": colors.canvasAlt,
    "--landing-surface": colors.surface,
    "--landing-surface-elevated": colors.surfaceElevated,
    "--landing-ink": colors.ink,
    "--landing-ink-muted": colors.inkMuted,
    "--landing-accent": colors.accent,
    "--landing-accent-soft": colors.accentSoft,
    "--landing-border": colors.border,
    "--landing-spotlight": colors.spotlight,
    "--landing-accent-foreground":
      theme.designPrinciple === "clinical" || theme.designPrinciple === "minimal"
        ? "#08121f"
        : "#ffffff",
  } as CSSProperties;
}

function UnknownSection({
  section,
  theme,
}: {
  section: Section;
  theme: ResolvedLandingTheme;
}) {
  return (
    <section id={section.id}>
      <Container theme={theme}>
        <Card theme={theme}>
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 h-5 w-5 text-[var(--landing-accent)]" />
            <div>
              <p
                style={{
                  color: "var(--landing-ink)",
                  fontFamily: theme.typography.headingFamily,
                }}
              >
                Unsupported section
              </p>
              <p
                className="mt-2"
                style={{
                  color: "var(--landing-ink-muted)",
                  fontFamily: theme.typography.bodyFamily,
                }}
              >
                The renderer received a section type it does not understand yet, so it safely skipped to a fallback card.
              </p>
            </div>
          </div>
        </Card>
      </Container>
    </section>
  );
}

function renderSection(section: Section, theme: ResolvedLandingTheme): ReactNode {
  switch (section.type) {
    case "services":
      return <ServicesSection section={section as ServicesSectionType} theme={theme} />;
    case "pillars":
      return <PillarsSection section={section as PillarsSectionType} theme={theme} />;
    case "faq":
      return <FAQSection section={section as FAQSectionType} theme={theme} />;
    case "reviews":
      return <ReviewsSection section={section as ReviewsSectionType} theme={theme} />;
    case "hours":
      return <HoursSection section={section as HoursSectionType} theme={theme} />;
    case "snapshot":
      return <SnapshotSection section={section as SnapshotSectionType} theme={theme} />;
    case "contact":
      return <ContactSection section={section as ContactSectionType} theme={theme} />;
    case "gallery":
      return <GallerySection section={section as GallerySectionType} theme={theme} />;
    default:
      return <UnknownSection section={section} theme={theme} />;
  }
}

export function LandingPageRenderer({
  schema,
}: {
  schema: LandingPageSchema | unknown;
}) {
  const normalized = normalizeSchema(schema);
  const theme = resolveLandingTheme(normalized.theme);
  const rootVars = buildRootVars(theme);

  return (
    <div
      style={rootVars}
      className="relative overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            theme.effects.grid
              ? "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)"
              : undefined,
          backgroundSize: theme.effects.grid ? "72px 72px" : undefined,
          opacity: theme.effects.grid ? 0.35 : 1,
          maskImage: theme.effects.grid
            ? "linear-gradient(to bottom, rgba(0,0,0,0.5), rgba(0,0,0,0.08) 55%, transparent)"
            : undefined,
        }}
      />
      <div
        className="relative min-h-screen"
        style={{
          background: `radial-gradient(circle at top left, var(--landing-spotlight), transparent 26%), linear-gradient(180deg, var(--landing-canvas) 0%, var(--landing-canvas-alt) 100%)`,
          color: "var(--landing-ink)",
          paddingBlock: theme.spacing.shellPadding,
        }}
      >
        {normalized.navigation?.items.length ? (
          <header className="py-4">
            <Container theme={theme} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p
                  className="uppercase tracking-[0.32em]"
                  style={{
                    color: "var(--landing-accent)",
                    fontFamily: theme.typography.labelFamily,
                    fontSize: theme.typography.labelSize,
                  }}
                >
                  {normalized.company.name}
                </p>
              </div>
              <nav className="flex flex-wrap items-center gap-4">
                {normalized.navigation.items.slice(0, 6).map((item) => (
                  <Link
                    key={item.target}
                    href={item.target}
                    className="text-sm"
                    style={{
                      color: "var(--landing-ink-muted)",
                      fontFamily: theme.typography.bodyFamily,
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </Container>
          </header>
        ) : null}

        <HeroSection schema={normalized} theme={theme} />

        <main
          className="relative"
          style={{
            display: "grid",
            gap: theme.spacing.sectionY,
          }}
        >
          {normalized.sections.map((section) => {
            return <div key={section.id || section.type}>{renderSection(section, theme)}</div>;
          })}
        </main>

        {normalized.missingData?.length ? (
          <section className="pt-16">
            <Container theme={theme}>
              <Card theme={theme}>
                <p
                  className="uppercase tracking-[0.32em]"
                  style={{
                    color: "var(--landing-accent)",
                    fontFamily: theme.typography.labelFamily,
                    fontSize: theme.typography.labelSize,
                  }}
                >
                  Missing data
                </p>
                <p
                  className="mt-3"
                  style={{
                    color: "var(--landing-ink-muted)",
                    fontFamily: theme.typography.bodyFamily,
                  }}
                >
                  {normalized.missingData.join(", ")}
                </p>
              </Card>
            </Container>
          </section>
        ) : null}

        <FooterSection schema={normalized} theme={theme} />
      </div>
    </div>
  );
}
