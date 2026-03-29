"use client";

import type { CSSProperties, ReactNode } from "react";
import { Card, CardBody, Chip } from "@heroui/react";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getPitchTemplate } from "@/lib/pitch-data";
import { cn } from "@/lib/utils";

type PreviewData = {
  client_name: string;
  original_url: string;
  template_id: string;
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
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

type LegacyServiceItem = {
  title: string;
  description: string;
};

type LegacyTestimonialItem = {
  quote: string;
  author: string;
};

type GeneratedSectionItem = {
  title: string;
  description: string;
  meta: string | null;
};

type GeneratedSection = {
  id: string;
  type: "story" | "services" | "gallery" | "testimonials" | "stats" | "process" | "contact" | "cta";
  eyebrow: string;
  headline: string;
  body: string;
  variant: string;
  items: GeneratedSectionItem[];
};

type GeneratedLandingPage = {
  version: "v2";
  siteTitle: string;
  industry: string;
  confidence: number;
  designSystem: {
    voice: string;
    atmosphere: string;
    layoutStyle: "editorial" | "immersive" | "split" | "stacked" | "mosaic";
    density: "airy" | "balanced" | "compact";
    borderRadius: "soft" | "rounded" | "sharp";
    palette: {
      background: string;
      foreground: string;
      accent: string;
      accentSoft: string;
      surface: string;
      surfaceAlt: string;
      border: string;
    };
    typography: {
      headingFontId: string | null;
      headingFontName: string | null;
      bodyFontId: string | null;
      bodyFontName: string | null;
      headingScale: "display" | "headline" | "editorial";
    };
    motion: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string | null;
    proofPoints: string[];
  };
  sections: GeneratedSection[];
  contact: {
    email: string | null;
    phone: string | null;
    address: string | null;
    ctaLabel: string;
  };
  footer: {
    note: string;
    cta: string | null;
  };
  notes: string[];
};

function getSchemaArray<T>(value: unknown, fallback: T[]) {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function getNullableString(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

function fontClassFor(fontId: string | null, fallback: string) {
  const fontMap = {
    "space-grotesk": "font-[family-name:var(--font-space-grotesk)]",
    manrope: "font-[family-name:var(--font-manrope)]",
    bricolage: "font-[family-name:var(--font-bricolage)]",
    "instrument-serif": "font-[family-name:var(--font-instrument-serif)]",
  } as const;

  return (fontId && fontMap[fontId as keyof typeof fontMap]) ?? fallback;
}

function radiusClass(radius: GeneratedLandingPage["designSystem"]["borderRadius"]) {
  if (radius === "sharp") return "rounded-[20px]";
  if (radius === "soft") return "rounded-[36px]";
  return "rounded-[28px]";
}

function densityGap(density: GeneratedLandingPage["designSystem"]["density"]) {
  if (density === "airy") return "space-y-10";
  if (density === "compact") return "space-y-5";
  return "space-y-7";
}

function heroHeadingScale(scale: GeneratedLandingPage["designSystem"]["typography"]["headingScale"]) {
  if (scale === "editorial") return "text-5xl md:text-7xl";
  if (scale === "headline") return "text-4xl md:text-6xl";
  return "text-5xl md:text-[5.5rem]";
}

function sectionGridClass(layoutStyle: GeneratedLandingPage["designSystem"]["layoutStyle"]) {
  if (layoutStyle === "mosaic") return "md:grid-cols-2 xl:grid-cols-4";
  if (layoutStyle === "immersive") return "md:grid-cols-2 xl:grid-cols-3";
  if (layoutStyle === "editorial") return "md:grid-cols-2";
  return "md:grid-cols-2 xl:grid-cols-3";
}

function paletteFromPreview(preview: PreviewData) {
  const brand = preview.brand_colors ?? [];
  return {
    background: "#08111f",
    foreground: "#f8fafc",
    accent: brand[0] ?? "#7c3aed",
    accentSoft: brand[1] ?? "#f97316",
    surface: "rgba(255,255,255,0.88)",
    surfaceAlt: "rgba(255,255,255,0.72)",
    border: "rgba(255,255,255,0.35)",
  };
}

function buildLegacyPage(preview: PreviewData): GeneratedLandingPage {
  const schema = preview.processed_schema ?? {};
  const template = getPitchTemplate(preview.template_id);
  const legacyServices = getSchemaArray<LegacyServiceItem>(schema.services, []);
  const legacyTestimonials = getSchemaArray<LegacyTestimonialItem>(schema.testimonials, []);
  const legacyNotes = getSchemaArray<string>(schema.notes, []);
  const imageSuggestions = (schema.imageSuggestions as
    | { hero?: string | null; gallery?: string[]; logo?: string | null }
    | undefined) ?? {
    hero: null,
    gallery: [],
    logo: null,
  };
  const galleryItems = Array.isArray(imageSuggestions.gallery) ? imageSuggestions.gallery : [];
  const contact = (schema.contact as
    | { email?: string | null; phone?: string | null; address?: string | null }
    | undefined) ?? {
    email: null,
    phone: null,
    address: null,
  };

  return {
    version: "v2",
    siteTitle: preview.client_name,
    industry: getString(schema.industry, "service business"),
    confidence:
      typeof schema.confidence === "number" && Number.isFinite(schema.confidence)
        ? schema.confidence
        : 0.72,
    designSystem: {
      voice: template.mood,
      atmosphere: "premium redesign proposal shaped from live business material",
      layoutStyle:
        template.layout === "storyboard"
          ? "mosaic"
          : template.layout === "split"
            ? "split"
            : template.layout === "immersive"
              ? "immersive"
              : template.layout === "editorial"
                ? "editorial"
                : "stacked",
      density: "balanced",
      borderRadius: "rounded",
      palette: paletteFromPreview(preview),
      typography: {
        headingFontId: null,
        headingFontName: template.headingFontLabel,
        bodyFontId: null,
        bodyFontName: template.bodyFontLabel,
        headingScale: template.layout === "editorial" ? "editorial" : "headline",
      },
      motion: "steady cinematic reveals with polished scrolling rhythm",
    },
    hero: {
      eyebrow: getString(schema.industry, "custom pitch"),
      headline: getString(
        schema.hero_headline,
        `a stronger online story for ${preview.client_name}`,
      ),
      subheadline: getString(
        schema.hero_subheadline,
        "we turned the current website into a clearer, more persuasive landing page that makes the value obvious in seconds.",
      ),
      primaryCta: "book the walkthrough",
      secondaryCta: "compare with current site",
      proofPoints: legacyServices.slice(0, 3).map((item) => item.title),
    },
    sections: [
      {
        id: "story",
        type: "story",
        eyebrow: "about this concept",
        headline: "built to feel more premium the moment someone lands",
        body: getString(
          schema.about_summary,
          "this version sharpens the offer, clarifies trust signals, and gives visitors a cleaner next step.",
        ),
        variant: "split-story",
        items: legacyNotes.slice(0, 2).map((note) => ({
          title: "strategy note",
          description: note,
          meta: null,
        })),
      },
      {
        id: "services",
        type: "services",
        eyebrow: "page system",
        headline: "the landing page is built around these conversion moves",
        body: "same business, same offer, stronger framing.",
        variant: "card-grid",
        items:
          legacyServices.length > 0
            ? legacyServices.map((item) => ({ ...item, meta: null }))
            : [
                {
                  title: "clearer positioning",
                  description: "lead with the promise that matters most to the people already considering you.",
                  meta: null,
                },
                {
                  title: "stronger trust signals",
                  description: "use clearer structure, proof, and contact moments so the business feels credible fast.",
                  meta: null,
                },
                {
                  title: "better conversion flow",
                  description: "guide visitors from interest to action without forcing them to hunt for next steps.",
                  meta: null,
                },
              ],
      },
      {
        id: "gallery",
        type: "gallery",
        eyebrow: "visual direction",
        headline: "imagery and atmosphere built around the chosen style",
        body: getNullableString(imageSuggestions.hero) ?? "lead with a clean visual that supports the offer, not a generic stock banner.",
        variant: "moodboard",
        items:
          galleryItems.length > 0
            ? galleryItems.slice(0, 4).map((item) => ({
                title: "image cue",
                description: item,
                meta: null,
              }))
            : [
                {
                  title: "hero image",
                  description: `${preview.client_name} storefront or service moment`,
                  meta: null,
                },
                {
                  title: "supporting image",
                  description: "clean product or team photography",
                  meta: null,
                },
                {
                  title: "detail image",
                  description: "before-and-after transformation highlight",
                  meta: null,
                },
              ],
      },
      {
        id: "testimonials",
        type: "testimonials",
        eyebrow: "client voice",
        headline: "the new direction feels sharper at a glance",
        body: "we keep proof visible and persuasive without forcing fake certainty.",
        variant: "quote-wall",
        items:
          legacyTestimonials.length > 0
            ? legacyTestimonials.map((item) => ({
                title: item.author,
                description: item.quote,
                meta: null,
              }))
            : [
                {
                  title: "sample client reaction",
                  description:
                    "this direction feels more premium, more focused, and much easier to trust at a glance.",
                  meta: null,
                },
              ],
      },
      {
        id: "contact",
        type: "contact",
        eyebrow: "contact details carried over",
        headline: "everything needed to start the conversation",
        body: preview.original_url,
        variant: "contact-panel",
        items: [
          { title: "website", description: preview.original_url, meta: null },
          { title: "email", description: contact.email ?? "not provided", meta: null },
          { title: "phone", description: contact.phone ?? "not provided", meta: null },
          { title: "address", description: contact.address ?? "not provided", meta: null },
        ],
      },
    ],
    contact: {
      email: contact.email ?? null,
      phone: contact.phone ?? null,
      address: contact.address ?? null,
      ctaLabel: "leave feedback",
    },
    footer: {
      note: legacyNotes[0] ?? "ai-shaped from the live site and tuned into a stronger landing page story.",
      cta: "leave feedback",
    },
    notes: legacyNotes,
  };
}

function getGeneratedLandingPage(preview: PreviewData) {
  const generated = preview.generated_landing_page_data ?? preview.processed_schema;
  if (
    generated &&
    typeof generated === "object" &&
    (generated as { version?: unknown }).version === "v2" &&
    Array.isArray((generated as { sections?: unknown }).sections)
  ) {
    return generated as GeneratedLandingPage;
  }

  return buildLegacyPage(preview);
}

function CTAButton({
  label,
  style,
  inverted = false,
}: {
  label: string;
  style: CSSProperties;
  inverted?: boolean;
}) {
  return (
    <Button
      radius="full"
      className={cn("border px-6", inverted ? "text-white" : "text-black")}
      style={style}
      endContent={<ArrowRight className="h-4 w-4" />}
    >
      {label}
    </Button>
  );
}

function InfoPill({ icon, value, style }: { icon: ReactNode; value: string; style: CSSProperties }) {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm backdrop-blur-md"
      style={style}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
}

function SurfaceCard({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card className={cn("overflow-hidden border shadow-[0_18px_60px_rgba(15,23,42,0.08)]", className)} style={style}>
      <CardBody className="gap-4 p-6">{children}</CardBody>
    </Card>
  );
}

function renderSection(
  section: GeneratedSection,
  page: GeneratedLandingPage,
  preview: PreviewData,
  profile: ProfileData | null,
  headingClassName: string,
) {
  const palette = page.designSystem.palette;
  const rounded = radiusClass(page.designSystem.borderRadius);
  const cardStyle = {
    background: section.variant.includes("contrast") ? palette.surfaceAlt : palette.surface,
    borderColor: palette.border,
    color: palette.foreground,
  } satisfies CSSProperties;

  if (section.type === "story" || section.type === "cta") {
    return (
      <section key={section.id} className="grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
        <SurfaceCard className={rounded} style={cardStyle}>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
            {section.eyebrow}
          </p>
          <h2 className={cn("text-3xl font-semibold", headingClassName)}>{section.headline}</h2>
          <p className="text-base leading-7 opacity-85">{section.body}</p>
        </SurfaceCard>
        <SurfaceCard className={rounded} style={cardStyle}>
          {(section.items.length > 0 ? section.items : page.notes.slice(0, 3).map((note, index) => ({
            title: `note ${index + 1}`,
            description: note,
            meta: null,
          }))).map((item) => (
            <div key={`${section.id}-${item.title}`} className="border-b pb-4 last:border-b-0 last:pb-0" style={{ borderColor: palette.border }}>
              <p className="text-sm uppercase tracking-[0.24em]" style={{ color: palette.accent }}>
                {item.title}
              </p>
              <p className="mt-2 text-sm leading-7 opacity-80">{item.description}</p>
              {item.meta ? <p className="mt-2 text-xs uppercase tracking-[0.2em] opacity-60">{item.meta}</p> : null}
            </div>
          ))}
        </SurfaceCard>
      </section>
    );
  }

  if (section.type === "contact") {
    const contactRows = [
      { label: "website", value: preview.original_url, icon: <Globe className="h-4 w-4" /> },
      { label: "email", value: page.contact.email, icon: <Mail className="h-4 w-4" /> },
      { label: "phone", value: page.contact.phone, icon: <Phone className="h-4 w-4" /> },
      { label: "address", value: page.contact.address, icon: <MapPin className="h-4 w-4" /> },
      {
        label: "creator",
        value: profile?.public_email ?? "set your creator email in settings",
        icon: <BadgeCheck className="h-4 w-4" />,
      },
    ];

    return (
      <section key={section.id} className="grid gap-5 md:grid-cols-[0.95fr_1.05fr]">
        <SurfaceCard className={rounded} style={cardStyle}>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
            {section.eyebrow}
          </p>
          <h2 className={cn("text-3xl font-semibold", headingClassName)}>{section.headline}</h2>
          <p className="text-base leading-7 opacity-85">{section.body}</p>
        </SurfaceCard>
        <SurfaceCard className={rounded} style={cardStyle}>
          <div className="space-y-4">
            {contactRows.map((row) =>
              row.value ? (
                <div key={`${section.id}-${row.label}`} className="flex items-center gap-3">
                  <span style={{ color: palette.accent }}>{row.icon}</span>
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] opacity-60">{row.label}</p>
                    <p className="text-sm">{row.value}</p>
                  </div>
                </div>
              ) : null,
            )}
          </div>
        </SurfaceCard>
      </section>
    );
  }

  const columnClass =
    section.type === "gallery"
      ? "md:grid-cols-2 xl:grid-cols-3"
      : section.type === "stats"
        ? "md:grid-cols-2 xl:grid-cols-4"
        : sectionGridClass(page.designSystem.layoutStyle);

  return (
    <section key={section.id} className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
            {section.eyebrow}
          </p>
          <h2 className={cn("text-3xl font-semibold", headingClassName)}>{section.headline}</h2>
        </div>
        <p className="max-w-2xl text-sm leading-7 opacity-80">{section.body}</p>
      </div>

      <div className={cn("grid gap-4", columnClass)}>
        {section.items.map((item, index) => {
          const tileStyle =
            section.type === "gallery"
              ? {
                  background: `linear-gradient(160deg, ${palette.accent}, ${
                    index % 2 === 0 ? palette.accentSoft : palette.foreground
                  })`,
                  borderColor: palette.border,
                  color: "#ffffff",
                }
              : {
                  background: index % 2 === 0 ? palette.surface : palette.surfaceAlt,
                  borderColor: palette.border,
                  color: palette.foreground,
                };

          return (
            <SurfaceCard key={`${section.id}-${item.title}-${index}`} className={rounded} style={tileStyle}>
              {section.type !== "gallery" ? (
                <div className="h-1.5 w-16 rounded-full" style={{ background: palette.accent }} />
              ) : null}
              <p
                className="text-xs uppercase tracking-[0.22em]"
                style={{ color: section.type === "gallery" ? "rgba(255,255,255,0.76)" : palette.accent }}
              >
                {item.meta ?? section.type}
              </p>
              <h3 className={cn("text-2xl font-semibold", headingClassName)}>{item.title}</h3>
              <p className="text-sm leading-7 opacity-85">{item.description}</p>
            </SurfaceCard>
          );
        })}
      </div>
    </section>
  );
}

export function PublicPreviewRenderer({
  preview,
  profile,
  onFeedbackPress,
  showFloatingFeedback = true,
}: {
  preview: PreviewData;
  profile: ProfileData | null;
  onFeedbackPress: () => void;
  showFloatingFeedback?: boolean;
}) {
  const page = getGeneratedLandingPage(preview);
  const fallbackTemplate = getPitchTemplate(preview.template_id);
  const palette = page.designSystem.palette;
  const rounded = radiusClass(page.designSystem.borderRadius);
  const headingClassName = cn(
    "tracking-tight",
    fontClassFor(page.designSystem.typography.headingFontId, fallbackTemplate.headingFont),
  );
  const bodyClassName = fontClassFor(
    page.designSystem.typography.bodyFontId,
    fallbackTemplate.bodyFont,
  );
  const wrapperClassName = cn("pb-24", densityGap(page.designSystem.density), bodyClassName);
  const heroStyle = {
    backgroundImage: `radial-gradient(circle at 8% 12%, ${palette.accent}55, transparent 28%), radial-gradient(circle at 88% 18%, ${palette.accentSoft}50, transparent 24%), linear-gradient(145deg, ${palette.background} 0%, ${palette.accent} 48%, ${palette.foreground} 140%)`,
    color: "#ffffff",
  } satisfies CSSProperties;
  const shellStyle = {
    backgroundColor: palette.background,
    color: palette.foreground,
  } satisfies CSSProperties;

  const proofPoints = page.hero.proofPoints.length > 0 ? page.hero.proofPoints : page.notes.slice(0, 3);
  const heroCols =
    page.designSystem.layoutStyle === "split"
      ? "md:grid-cols-[1.15fr_0.85fr]"
      : page.designSystem.layoutStyle === "editorial"
        ? "md:grid-cols-[0.95fr_1.05fr]"
        : "md:grid-cols-[1.05fr_0.95fr]";

  return (
    <div className={wrapperClassName} style={shellStyle}>
      <section
        className={cn(
          "noise-overlay overflow-hidden px-8 py-10 md:px-10 md:py-14",
          rounded,
        )}
        style={heroStyle}
      >
        <div className={cn("grid gap-8", heroCols)}>
          <div className="space-y-6">
            <div className="flex flex-wrap gap-3">
              <Chip className="border-white/20 bg-white/12 text-white" variant="flat">
                {page.hero.eyebrow}
              </Chip>
              <Chip className="border-white/20 bg-white/12 text-white" variant="flat">
                {page.industry}
              </Chip>
              <Chip className="border-white/20 bg-white/12 text-white" variant="flat">
                {page.designSystem.voice}
              </Chip>
            </div>

            <div className="space-y-4">
              <h1 className={cn("max-w-5xl font-semibold", heroHeadingScale(page.designSystem.typography.headingScale), headingClassName)}>
                {page.hero.headline}
              </h1>
              <p className="max-w-3xl text-lg text-white/82">{page.hero.subheadline}</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <CTAButton
                label={page.hero.primaryCta}
                style={{
                  background: "#ffffff",
                  borderColor: "rgba(255,255,255,0.85)",
                  color: palette.background,
                }}
              />
              {page.hero.secondaryCta ? (
                <CTAButton
                  label={page.hero.secondaryCta}
                  inverted
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderColor: "rgba(255,255,255,0.32)",
                    color: "#ffffff",
                  }}
                />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <InfoPill
                icon={<Sparkles className="h-4 w-4" />}
                value="ai-built from the creative brief"
                style={{
                  borderColor: "rgba(255,255,255,0.24)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                }}
              />
              <InfoPill
                icon={<BriefcaseBusiness className="h-4 w-4" />}
                value={page.designSystem.atmosphere}
                style={{
                  borderColor: "rgba(255,255,255,0.24)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                }}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-rows-[auto_auto_1fr]">
            <SurfaceCard
              className={rounded}
              style={{
                background: "rgba(255,255,255,0.9)",
                borderColor: "rgba(255,255,255,0.32)",
                color: palette.background,
              }}
            >
              <p className="text-xs uppercase tracking-[0.28em]" style={{ color: palette.accent }}>
                page title
              </p>
              <p className={cn("text-2xl font-semibold", headingClassName)}>{page.siteTitle}</p>
              <p className="text-sm leading-7 opacity-75">
                {page.footer.note}
              </p>
            </SurfaceCard>

            <div className="grid gap-4 md:grid-cols-2">
              {proofPoints.slice(0, 2).map((item, index) => (
                <SurfaceCard
                  key={`${item}-${index}`}
                  className={rounded}
                  style={{
                    background: index % 2 === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.12)",
                    borderColor: "rgba(255,255,255,0.22)",
                    color: "#ffffff",
                  }}
                >
                  <p className="text-xs uppercase tracking-[0.24em] text-white/68">focus area</p>
                  <p className={cn("text-xl font-semibold", headingClassName)}>{item}</p>
                </SurfaceCard>
              ))}
            </div>

            <SurfaceCard
              className={rounded}
              style={{
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#ffffff",
              }}
            >
              <p className="text-xs uppercase tracking-[0.24em] text-white/70">build note</p>
              <p className="text-sm leading-7 text-white/82">
                {page.notes[0] ??
                  "this page is generated from the creative brief, so the layout rhythm and section treatment are tuned to this business instead of a stock template."}
              </p>
            </SurfaceCard>
          </div>
        </div>
      </section>

      {page.sections.map((section) => renderSection(section, page, preview, profile, headingClassName))}

      {profile?.show_branding ? (
        <section>
          <SurfaceCard
            className={rounded}
            style={{
              background: page.designSystem.palette.surface,
              borderColor: page.designSystem.palette.border,
              color: page.designSystem.palette.foreground,
            }}
          >
            <p className="text-xs uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
              creator
            </p>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className={cn("text-3xl font-semibold", headingClassName)}>
                  {profile.business_name || profile.full_name || "your studio"}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 opacity-80">
                  {profile.tagline || "turn any website into a winning proposal"}
                </p>
              </div>
              <div className="text-sm opacity-80">
                <p>{profile.public_email || "add your email in settings"}</p>
                <p>{profile.website_url || "share your site here once it’s ready"}</p>
              </div>
            </div>
          </SurfaceCard>
        </section>
      ) : null}

      <footer
        className={cn("border px-6 py-5 text-sm", rounded)}
        style={{
          borderColor: palette.border,
          background: page.designSystem.palette.surfaceAlt,
          color: page.designSystem.palette.foreground,
        }}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl leading-7 opacity-80">{page.footer.note}</p>
          {page.footer.cta ? (
            <Button
              radius="full"
              className="border"
              style={{
                background: palette.accent,
                borderColor: palette.accent,
                color: "#ffffff",
              }}
              onPress={onFeedbackPress}
            >
              {page.footer.cta}
            </Button>
          ) : null}
        </div>
      </footer>

      {showFloatingFeedback ? (
        <Button
          color="primary"
          radius="full"
          className="fixed bottom-6 right-6 z-30 shadow-xl"
          style={{
            background: palette.accent,
            color: "#ffffff",
          }}
          onPress={onFeedbackPress}
        >
          {page.contact.ctaLabel}
        </Button>
      ) : null}
    </div>
  );
}
