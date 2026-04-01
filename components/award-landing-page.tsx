"use client";

import { useMemo } from "react";
import type { CSSProperties } from "react";
import { Card, CardBody, Chip } from "@heroui/react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock3, MapPin, Phone, Sparkles } from "lucide-react";

import { PitchButton } from "@/components/ui/button";
import type { LandingPageConfig } from "@/lib/landing-page-config";
import { cn } from "@/lib/utils";

type PreviewData = {
  client_name: string;
  original_url: string;
  template_id: string;
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
  generated_landing_page_code: string | null;
  brand_colors: string[] | null;
};

type ProfileData = {
  full_name: string | null;
  business_name: string | null;
  tagline: string | null;
  public_email: string | null;
  website_url: string | null;
  instagram_url: string | null;
  show_branding: boolean;
};

function buildTheme(config: LandingPageConfig) {
  const [base = "#10151f", secondary = "#7f1812", accent = "#b53b31", glow = "#ffe26a", cream = "#fff6dc"] =
    config.design.colors;

  return {
    base,
    secondary,
    accent,
    glow,
    cream,
    surfaceDark: "rgba(16,21,31,0.72)",
    surfaceLight: "rgba(255,246,220,0.9)",
    borderDark: "rgba(255,246,220,0.14)",
    borderLight: "rgba(16,21,31,0.12)",
    textDark: cream,
    textLight: base,
  };
}

function clampArray<T>(items: T[], fallback: T[]) {
  return items.length ? items : fallback;
}

function headingClass(fontId: string | null) {
  if (fontId === "instrument-serif") return "font-[family-name:var(--font-instrument-serif)]";
  if (fontId === "bricolage") return "font-[family-name:var(--font-bricolage)]";
  if (fontId === "space-grotesk") return "font-[family-name:var(--font-space-grotesk)]";
  return "font-[family-name:var(--font-manrope)]";
}

function bodyClass(fontId: string | null) {
  if (fontId === "space-grotesk") return "font-[family-name:var(--font-space-grotesk)]";
  return "font-[family-name:var(--font-manrope)]";
}

function SectionLabel({ children, color }: { children: string; color: string }) {
  return (
    <p className="text-[0.68rem] uppercase tracking-[0.34em]" style={{ color }}>
      {children}
    </p>
  );
}

function GlowArc({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        "absolute rounded-full border border-white/10 blur-[2px]",
        className,
      )}
      style={style}
    />
  );
}

export function AwardLandingPage({
  config,
  preview,
  profile,
  onFeedbackPress,
}: {
  config: LandingPageConfig;
  preview: PreviewData;
  profile: ProfileData | null;
  onFeedbackPress: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const theme = useMemo(() => buildTheme(config), [config]);
  const headingFont = headingClass(config.design.typography.headingFontId);
  const bodyFont = bodyClass(config.design.typography.bodyFontId);
  const containerWidth =
    config.layout.family === "gallery-mosaic" ? "max-w-[1480px]" : "max-w-[1380px]";
  const heroGridClass =
    config.layout.heroVariant === "split-story"
      ? "lg:grid-cols-[0.92fr_1.08fr]"
      : config.layout.heroVariant === "stacked-marquee"
        ? "lg:grid-cols-1"
        : "lg:grid-cols-[1.08fr_0.92fr]";
  const sectionPadding =
    config.layout.density === "airy"
      ? "py-24 md:py-32"
      : config.layout.density === "compact"
        ? "py-16 md:py-18"
        : "py-20 md:py-24";
  const orderedSections = clampArray(config.layout.sectionOrder, [
    "hero",
    "services",
    "narrative",
    "principles",
    "philosophy",
    "contact",
    "footer",
  ]);
  const sectionMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-10%" },
        transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
      };

  return (
    <div
      className={cn("relative overflow-hidden", bodyFont)}
      style={{
        background:
          config.layout.contrastMode === "dark-first"
            ? `linear-gradient(180deg, ${theme.base} 0%, #151924 32%, ${theme.cream} 32%, ${theme.cream} 72%, ${theme.base} 72%, #161b27 100%)`
            : theme.cream,
        color: theme.textDark,
      }}
    >
      <section className="relative overflow-hidden px-6 pb-24 pt-8 md:px-10 md:pb-32 md:pt-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(255,226,106,0.08),transparent_24%),radial-gradient(circle_at_78%_14%,rgba(181,59,49,0.24),transparent_30%),linear-gradient(135deg,rgba(16,21,31,1)_0%,rgba(35,19,23,0.98)_52%,rgba(16,21,31,1)_100%)]" />
        <GlowArc className="left-[-12%] top-16 h-[28rem] w-[28rem]" style={{ borderColor: `${theme.glow}22` }} />
        <GlowArc className="right-[-8%] top-24 h-[22rem] w-[22rem]" style={{ borderColor: `${theme.accent}3a` }} />
        <GlowArc className="left-[12%] top-[28rem] h-[16rem] w-[34rem]" style={{ borderColor: `${theme.cream}12` }} />

        <div className={cn("relative mx-auto", containerWidth)}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <Chip className="border-white/10 bg-white/6 text-[#fff6dc]" variant="flat">
                {config.company.location ?? config.company.industry}
              </Chip>
              <Chip className="border-white/10 bg-white/6 text-[#fff6dc]" variant="flat">
                {config.design.philosophy}
              </Chip>
            </div>
            <div className="hidden text-xs uppercase tracking-[0.28em] text-[#fff6dc]/60 md:block">
              {config.design.motion.name}
            </div>
          </div>

          <div className={cn("grid gap-8 lg:gap-10", heroGridClass)}>
            <motion.div className="relative space-y-8" {...sectionMotion}>
              <div className="space-y-5">
                <SectionLabel color={`${theme.cream}b8`}>{config.hero.eyebrow}</SectionLabel>
                <h1
                  className={cn(
                    "max-w-4xl text-[3.25rem] font-semibold leading-[0.92] tracking-[-0.05em] md:text-[5.6rem]",
                    headingFont,
                  )}
                >
                  {config.hero.headline}
                </h1>
                <p className="max-w-2xl text-base leading-8 text-[#fff6dc]/76 md:text-lg">
                  {config.hero.supportingText}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <PitchButton
                  radius="full"
                  className="border-0 px-6 text-[0.92rem]"
                  style={{ background: theme.cream, color: theme.base }}
                >
                  {config.hero.primaryCta}
                </PitchButton>
                {config.hero.secondaryCta ? (
                  <PitchButton
                    radius="full"
                    variant="bordered"
                    className="border px-6 text-[0.92rem]"
                    style={{ borderColor: `${theme.cream}44`, color: theme.cream }}
                  >
                    {config.hero.secondaryCta}
                  </PitchButton>
                ) : null}
              </div>

              <div className={cn(
                "grid gap-3",
                config.layout.heroVariant === "stacked-marquee" ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3",
              )}>
                {config.hero.utilityItems.map((item) => (
                  <div
                    key={item}
                    className="rounded-[1.75rem] border px-4 py-4 backdrop-blur-md"
                    style={{
                      background: "rgba(255,246,220,0.05)",
                      borderColor: `${theme.cream}18`,
                    }}
                  >
                    <p className="text-sm leading-6 text-[#fff6dc]/82">{item}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              className={cn("relative", config.layout.heroVariant === "stacked-marquee" ? "lg:max-w-[960px]" : "")}
              {...sectionMotion}
            >
              <div className="relative overflow-hidden rounded-[2rem] border p-5 md:p-7" style={{ background: theme.surfaceDark, borderColor: theme.borderDark }}>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,226,106,0.12),transparent_26%),radial-gradient(circle_at_70%_55%,rgba(181,59,49,0.2),transparent_28%)]" />
                <div className="relative space-y-6">
                  <div className="flex items-center justify-between">
                    <SectionLabel color={`${theme.glow}`}>{config.hero.floatingCardTitle}</SectionLabel>
                    <Sparkles className="h-4 w-4" style={{ color: theme.glow }} />
                  </div>

                  <div className={cn(
                    "grid gap-3",
                    config.layout.heroVariant === "split-story" ? "md:grid-cols-2" : "grid-cols-1",
                  )}>
                    {config.hero.floatingCardItems.map((item, index) => (
                      <Card
                        key={item}
                        className="overflow-hidden border"
                        style={{
                          background: index === 0 ? theme.surfaceLight : "rgba(255,246,220,0.08)",
                          borderColor: index === 0 ? theme.borderLight : theme.borderDark,
                          color: index === 0 ? theme.textLight : theme.textDark,
                        }}
                      >
                        <CardBody className="flex-row items-center justify-between gap-3 p-5">
                          <div>
                            <p className="text-[0.7rem] uppercase tracking-[0.28em] opacity-60">focus</p>
                            <p className={cn("mt-2 text-xl font-semibold tracking-[-0.03em]", headingFont)}>{item}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 opacity-70" />
                        </CardBody>
                      </Card>
                    ))}
                  </div>

                  <div className="rounded-[1.7rem] border p-5" style={{ borderColor: theme.borderDark, background: "rgba(255,246,220,0.06)" }}>
                    <p className="text-[0.7rem] uppercase tracking-[0.28em] text-[#fff6dc]/56">motif</p>
                    <p className={cn("mt-3 text-2xl font-semibold tracking-[-0.04em]", headingFont)}>
                      {config.motifs.concept}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {config.motifs.accents.map((accent) => (
                        <Chip
                          key={accent}
                          className="border-white/10 bg-white/6 text-[#fff6dc]"
                          variant="flat"
                        >
                          {accent}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {orderedSections.includes("services") ? (
      <motion.section className={cn("relative px-6 md:px-10", sectionPadding)} {...sectionMotion}>
        <div className={cn("mx-auto", containerWidth)}>
          <div className="mb-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <SectionLabel color={theme.accent}>{config.services.eyebrow}</SectionLabel>
              <h2 className={cn("mt-4 text-4xl font-semibold tracking-[-0.04em] text-[#10151f] md:text-6xl", headingFont)}>
                {config.services.headline}
              </h2>
            </div>
            <p className="max-w-2xl text-base leading-8 text-[#10151f]/74">{config.services.body}</p>
          </div>

          <div className={cn(
            "grid gap-4",
            config.layout.serviceVariant === "mosaic-cards"
              ? "lg:grid-cols-[0.88fr_1.12fr]"
              : "lg:grid-cols-[1.05fr_0.95fr]",
          )}>
            <div className="grid gap-4">
              {config.services.featured.map((service, index) => (
                <Card
                  key={service.title}
                  className={cn(
                    "overflow-hidden border",
                    config.layout.serviceVariant === "quiet-grid"
                      ? ""
                      : index === 0
                        ? "lg:mr-16"
                        : "lg:ml-16",
                  )}
                  style={{
                    background:
                      index === 0
                        ? `linear-gradient(145deg, ${theme.base} 0%, ${theme.secondary} 100%)`
                        : `linear-gradient(145deg, ${theme.secondary} 0%, ${theme.accent} 100%)`,
                    borderColor: "rgba(16,21,31,0.06)",
                    color: theme.cream,
                  }}
                >
                  <CardBody className="gap-4 p-8">
                    <SectionLabel color={`${theme.glow}`}>{index === 0 ? "featured treatment" : "focused treatment"}</SectionLabel>
                    <h3 className={cn("text-3xl font-semibold tracking-[-0.04em] md:text-4xl", headingFont)}>{service.title}</h3>
                    <p className="max-w-2xl text-base leading-8 text-[#fff6dc]/74">{service.description}</p>
                  </CardBody>
                </Card>
              ))}
            </div>

            <div className={cn(
              "grid gap-4",
              config.layout.serviceVariant === "mosaic-cards" ? "sm:grid-cols-2 lg:auto-rows-fr" : "sm:grid-cols-2",
            )}>
              {config.services.standard.map((service) => (
                <Card
                  key={service.title}
                  className={cn(
                    "overflow-hidden border",
                    config.layout.serviceVariant === "mosaic-cards" && service.title.length > 18 ? "sm:col-span-2" : "",
                  )}
                  style={{ background: "rgba(255,255,255,0.72)", borderColor: theme.borderLight }}
                >
                  <CardBody className="gap-3 p-6 text-[#10151f]">
                    <div className="h-[1px] w-16" style={{ background: theme.accent }} />
                    <h3 className={cn("text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{service.title}</h3>
                    <p className="text-sm leading-7 text-[#10151f]/72">{service.description}</p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {config.services.tags.map((tag) => (
              <Chip key={tag} className="border-[#10151f]/10 bg-white/76 text-[#10151f]" variant="flat">
                {tag}
              </Chip>
            ))}
          </div>
        </div>
      </motion.section>
      ) : null}

      {orderedSections.includes("narrative") ? (
      <motion.section className={cn("relative overflow-hidden px-6 md:px-10", sectionPadding)} {...sectionMotion}>
        <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(16,21,31,1)_0%,rgba(38,20,26,0.98)_100%)]" />
        <div className={cn(
          "relative mx-auto grid gap-6",
          containerWidth,
          config.layout.narrativeVariant === "timeline-panels" ? "lg:grid-cols-1" : "lg:grid-cols-[0.9fr_1.1fr]",
        )}>
          <div className="space-y-4">
            <SectionLabel color={theme.glow}>{config.narrative.eyebrow}</SectionLabel>
            <h2 className={cn("max-w-xl text-4xl font-semibold tracking-[-0.04em] text-[#fff6dc] md:text-5xl", headingFont)}>
              {config.narrative.headline}
            </h2>
            <p className="max-w-xl text-base leading-8 text-[#fff6dc]/74">{config.narrative.body}</p>
          </div>

          <div className={cn(
            "grid gap-4",
            config.layout.narrativeVariant === "timeline-panels" ? "md:grid-cols-1 lg:grid-cols-3" : "md:grid-cols-3",
          )}>
            {config.narrative.panels.map((panel, index) => (
              <Card
                key={panel.title}
                className="overflow-hidden border"
                style={{
                  background: index === 1 ? "rgba(255,246,220,0.9)" : "rgba(255,246,220,0.08)",
                  borderColor: theme.borderDark,
                  color: index === 1 ? theme.textLight : theme.textDark,
                }}
              >
                <CardBody className="gap-4 p-6">
                  <SectionLabel color={index === 1 ? theme.accent : `${theme.glow}`}>panel {index + 1}</SectionLabel>
                  <h3 className={cn("text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{panel.title}</h3>
                  <p className={cn("text-sm leading-7", index === 1 ? "text-[#10151f]/72" : "text-[#fff6dc]/74")}>
                    {panel.body}
                  </p>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </motion.section>
      ) : null}

      {orderedSections.includes("principles") ? (
      <motion.section className={cn("px-6 md:px-10", sectionPadding)} {...sectionMotion}>
        <div className={cn("mx-auto", containerWidth)}>
          <SectionLabel color={theme.accent}>{config.principles.eyebrow}</SectionLabel>
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <h2 className={cn("max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-[#10151f] md:text-5xl", headingFont)}>
              {config.principles.headline}
            </h2>
            <p className="max-w-2xl text-base leading-8 text-[#10151f]/72">{config.principles.body}</p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {config.principles.items.map((item) => (
              <div
                key={item.title}
                className="rounded-[1.75rem] border bg-white/76 p-6"
                style={{ borderColor: theme.borderLight }}
              >
                <p className="text-[0.68rem] uppercase tracking-[0.32em]" style={{ color: theme.accent }}>
                  principle
                </p>
                <h3 className={cn("mt-4 text-2xl font-semibold tracking-[-0.04em] text-[#10151f]", headingFont)}>
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#10151f]/72">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>
      ) : null}

      {orderedSections.includes("philosophy") ? (
      <motion.section className={cn("relative overflow-hidden px-6 md:px-10", sectionPadding)} {...sectionMotion}>
        <div className="absolute inset-0 bg-[linear-gradient(145deg,#fff6dc_0%,#f3e2c4_42%,#ead4bd_100%)]" />
        <div className={cn(
          "relative mx-auto grid gap-8",
          containerWidth,
          config.layout.family === "luxury-stack" ? "lg:grid-cols-1" : "lg:grid-cols-[0.95fr_1.05fr]",
        )}>
          <div className="space-y-4">
            <SectionLabel color={theme.accent}>{config.philosophy.eyebrow}</SectionLabel>
            <h2 className={cn("max-w-xl text-4xl font-semibold tracking-[-0.04em] text-[#10151f] md:text-6xl", headingFont)}>
              {config.philosophy.headline}
            </h2>
            {config.philosophy.quote ? (
              <p className={cn("max-w-lg text-2xl italic leading-tight text-[#7f1812]", headingFont)}>
                {config.philosophy.quote}
              </p>
            ) : null}
            <p className="max-w-xl text-base leading-8 text-[#10151f]/72">{config.philosophy.body}</p>
          </div>

          <div className="grid gap-4">
            {config.philosophy.pillars.map((pillar, index) => (
              <div
                key={pillar.title}
                className="rounded-[1.9rem] border p-6"
                style={{
                  background: index === 0 ? theme.base : "rgba(255,255,255,0.64)",
                  borderColor: index === 0 ? `${theme.base}18` : theme.borderLight,
                  color: index === 0 ? theme.cream : theme.base,
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[0.68rem] uppercase tracking-[0.32em] opacity-60">
                      {index + 1 < 10 ? `0${index + 1}` : index + 1}
                    </p>
                    <h3 className={cn("mt-3 text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{pillar.title}</h3>
                  </div>
                  <div className="mt-1 h-2 w-2 rounded-full" style={{ background: index === 0 ? theme.glow : theme.accent }} />
                </div>
                <p className={cn("mt-4 text-sm leading-7", index === 0 ? "text-[#fff6dc]/74" : "text-[#10151f]/72")}>
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>
      ) : null}

      {orderedSections.includes("contact") ? (
      <motion.section className={cn("px-6 md:px-10", sectionPadding)} {...sectionMotion}>
        <div className={cn("mx-auto rounded-[2.2rem] border p-6 md:p-8", containerWidth)} style={{ background: theme.base, borderColor: theme.borderDark }}>
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-5">
              <SectionLabel color={theme.glow}>{config.contact.eyebrow}</SectionLabel>
              <h2 className={cn("max-w-xl text-4xl font-semibold tracking-[-0.04em] text-[#fff6dc] md:text-5xl", headingFont)}>
                {config.contact.headline}
              </h2>
              <p className="max-w-xl text-base leading-8 text-[#fff6dc]/72">{config.contact.body}</p>
              <div className="flex flex-wrap gap-3">
                <PitchButton radius="full" className="border-0 px-6" style={{ background: theme.cream, color: theme.base }}>
                  {config.contact.primaryCta}
                </PitchButton>
                {config.contact.secondaryCta ? (
                  <PitchButton radius="full" variant="bordered" className="border px-6" style={{ borderColor: `${theme.cream}3a`, color: theme.cream }}>
                    {config.contact.secondaryCta}
                  </PitchButton>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="overflow-hidden border" style={{ background: "rgba(255,246,220,0.9)", borderColor: theme.borderLight }}>
                <CardBody className="gap-4 p-6 text-[#10151f]">
                  <Phone className="h-4 w-4" style={{ color: theme.accent }} />
                  <div>
                    <p className="text-[0.68rem] uppercase tracking-[0.32em] text-[#10151f]/54">call</p>
                    <p className={cn("mt-2 text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{config.contact.phone ?? "Phone available on request"}</p>
                  </div>
                </CardBody>
              </Card>
              <Card className="overflow-hidden border" style={{ background: "rgba(255,246,220,0.08)", borderColor: theme.borderDark }}>
                <CardBody className="gap-4 p-6 text-[#fff6dc]">
                  <MapPin className="h-4 w-4" style={{ color: theme.glow }} />
                  <div>
                    <p className="text-[0.68rem] uppercase tracking-[0.32em] text-[#fff6dc]/56">location</p>
                    <p className={cn("mt-2 text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{config.contact.location ?? "Location available on request"}</p>
                  </div>
                </CardBody>
              </Card>
              <Card className="overflow-hidden border md:col-span-2" style={{ background: "rgba(255,246,220,0.08)", borderColor: theme.borderDark }}>
                <CardBody className="gap-4 p-6 text-[#fff6dc]">
                  <Clock3 className="h-4 w-4" style={{ color: theme.glow }} />
                  <div className="grid gap-3 md:grid-cols-2">
                    {config.contact.hours.map((hour) => (
                      <div key={hour} className="rounded-[1.2rem] border px-4 py-3" style={{ borderColor: `${theme.cream}12` }}>
                        <p className="text-sm leading-6 text-[#fff6dc]/76">{hour}</p>
                      </div>
                    ))}
                  </div>
                  {config.contact.note ? (
                    <p className="text-sm leading-7 text-[#fff6dc]/62">{config.contact.note}</p>
                  ) : null}
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </motion.section>
      ) : null}

      <footer className="px-6 pb-24 pt-6 md:px-10">
        <div className={cn("mx-auto flex flex-col gap-5 border-t pt-6 md:flex-row md:items-end md:justify-between", containerWidth)} style={{ borderColor: `${theme.cream}18`, color: theme.cream }}>
          <div>
            <p className={cn("text-2xl font-semibold tracking-[-0.04em]", headingFont)}>{config.company.name}</p>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-[#fff6dc]/66">{config.footer.note}</p>
            {profile?.show_branding ? (
              <p className="mt-3 text-xs uppercase tracking-[0.28em] text-[#fff6dc]/44">
                crafted by {profile.business_name || profile.full_name || preview.client_name}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#fff6dc]/62">
            {config.footer.links.map((link) => (
              <span key={link}>{link}</span>
            ))}
          </div>
        </div>
      </footer>

      <PitchButton
        radius="full"
        className="fixed bottom-6 right-6 z-30 border-0 px-5 shadow-[0_20px_60px_rgba(0,0,0,0.24)]"
        style={{ background: theme.accent, color: theme.cream }}
        onPress={onFeedbackPress}
      >
        {config.contact.primaryCta}
      </PitchButton>
    </div>
  );
}
