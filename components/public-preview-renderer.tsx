"use client";

import * as React from "react";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import * as Babel from "@babel/standalone";
import {
  Accordion as HeroAccordion,
  AccordionItem as HeroAccordionItem,
  Card,
  CardBody,
  Chip,
  Divider,
} from "@heroui/react";
import * as FramerMotion from "framer-motion";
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
import * as LucideIcons from "lucide-react";
import { observe } from "twind/observe";
import { setup as setupTwind } from "twind/shim";

import { PitchButton } from "@/components/ui/button";
import { getPitchTemplate } from "@/lib/pitch-data";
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

const motion = FramerMotion.motion;
let twindReady = false;
const PITCH_DEFAULT_PREVIEW_IMAGE = "/pitch-default-preview-image.svg";

function decodeArbitraryValue(value: string) {
  return value.replace(/_/g, " ").trim();
}

function isColorLikeValue(value: string) {
  return /^(#|rgb|hsl|oklch|oklab|color-mix|var\()/.test(value);
}

function applyArbitraryClassFallbacks(root: HTMLElement) {
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];

  for (const element of elements) {
    for (const token of Array.from(element.classList)) {
      if (token.startsWith("bg-[") && token.endsWith("]")) {
        element.style.background = decodeArbitraryValue(token.slice(4, -1));
        continue;
      }

      if (token.startsWith("text-[") && token.endsWith("]")) {
        const value = decodeArbitraryValue(token.slice(6, -1));
        if (isColorLikeValue(value)) {
          element.style.color = value;
        } else {
          element.style.fontSize = value;
        }
        continue;
      }

      if (token.startsWith("border-[") && token.endsWith("]")) {
        element.style.borderColor = decodeArbitraryValue(token.slice(8, -1));
        continue;
      }

      if (token.startsWith("shadow-[") && token.endsWith("]")) {
        element.style.boxShadow = decodeArbitraryValue(token.slice(8, -1));
        continue;
      }

      if (token.startsWith("rounded-[") && token.endsWith("]")) {
        element.style.borderRadius = decodeArbitraryValue(token.slice(9, -1));
        continue;
      }

      if (token.startsWith("min-h-[") && token.endsWith("]")) {
        element.style.minHeight = decodeArbitraryValue(token.slice(7, -1));
        continue;
      }

      if (token.startsWith("max-w-[") && token.endsWith("]")) {
        element.style.maxWidth = decodeArbitraryValue(token.slice(7, -1));
        continue;
      }

      if (token.startsWith("tracking-[") && token.endsWith("]")) {
        element.style.letterSpacing = decodeArbitraryValue(token.slice(10, -1));
        continue;
      }

      if (token.startsWith("leading-[") && token.endsWith("]")) {
        element.style.lineHeight = decodeArbitraryValue(token.slice(9, -1));
        continue;
      }

      if (token.startsWith("z-[") && token.endsWith("]")) {
        element.style.zIndex = decodeArbitraryValue(token.slice(3, -1));
      }
    }
  }
}

function applyPreviewImageFallbacks(root: HTMLElement) {
  const imageElements = Array.from(root.querySelectorAll("img"));
  for (const imageElement of imageElements) {
    imageElement.removeAttribute("srcset");
    imageElement.removeAttribute("sizes");
    if (!imageElement.getAttribute("src")) {
      imageElement.src = PITCH_DEFAULT_PREVIEW_IMAGE;
    }

    imageElement.addEventListener(
      "error",
      () => {
        if (imageElement.src !== PITCH_DEFAULT_PREVIEW_IMAGE) {
          imageElement.src = PITCH_DEFAULT_PREVIEW_IMAGE;
        }
      },
      { once: true },
    );
  }

  const sourceElements = Array.from(root.querySelectorAll("picture source"));
  for (const sourceElement of sourceElements) {
    sourceElement.removeAttribute("srcset");
  }
}

function applyPreviewRuntimeFixes(root: HTMLElement) {
  root.style.width = "100%";
  root.style.maxWidth = "100%";
  root.style.overflowX = "hidden";

  applyPreviewImageFallbacks(root);
  applyArbitraryClassFallbacks(root);
}

function ensureTwindRuntime() {
  if (twindReady || typeof document === "undefined") return;
  setupTwind({ preflight: false });
  twindReady = true;
}

function RuntimeBadge({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return <span className={cn("inline-flex items-center", className)}>{children}</span>;
}

function RuntimeCard({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

function RuntimeCardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

function RuntimeCardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-2", className)} {...props}>
      {children}
    </div>
  );
}

function RuntimeCardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex items-center gap-3", className)} {...props}>
      {children}
    </div>
  );
}

function RuntimeLabel({
  className,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn("text-sm font-medium", className)} {...props}>
      {children}
    </label>
  );
}

function RuntimeSeparator({
  className,
  ...props
}: React.HTMLAttributes<HTMLHRElement>) {
  return <hr className={cn("border-0 border-t border-black/10", className)} {...props} />;
}

function RuntimeFallbackBlock({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

function RuntimeFallbackIcon(props: React.SVGProps<SVGSVGElement>) {
  return <span aria-hidden className={props.className} />;
}

function RuntimeButton({
  className,
  children,
  onPress,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  onPress?: React.MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button type="button" className={className} onClick={onPress ?? props.onClick} {...props}>
      {children}
    </button>
  );
}

function RuntimeInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />;
}

function RuntimeTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} />;
}

function RuntimeAccordion({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return <div className={cn("space-y-3", className)}>{children}</div>;
}

function RuntimeAccordionItem({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <details className={cn("group rounded-[1.5rem] border border-black/10 bg-white/70 px-5 py-4", className)}>
      {children}
    </details>
  );
}

function RuntimeAccordionTrigger({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <summary
      className={cn(
        "cursor-pointer list-none text-left text-base font-medium marker:content-none",
        className,
      )}
    >
      {children}
    </summary>
  );
}

function RuntimeAccordionContent({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return <div className={cn("pt-3 text-sm leading-7 opacity-80", className)}>{children}</div>;
}

class RuntimeLenis {
  constructor(_options?: unknown) {}

  on(_event: string, _callback: (...args: unknown[]) => void) {
    return this;
  }

  off(_event: string, _callback: (...args: unknown[]) => void) {
    return this;
  }

  raf(_time?: number) {
    return this;
  }

  start() {
    return this;
  }

  stop() {
    return this;
  }

  resize() {
    return this;
  }

  destroy() {
    return undefined;
  }

  scrollTo(_target?: unknown, _options?: unknown) {
    return this;
  }
}

function withFallbackExports<T extends object>(
  moduleValue: T,
  fallback: unknown,
) {
  return new Proxy(moduleValue, {
    get(target, prop, receiver) {
      if (Reflect.has(target, prop)) {
        return Reflect.get(target, prop, receiver);
      }

      if (prop === "__esModule") {
        return true;
      }

      if (prop === "default") {
        return Reflect.get(target, "default", receiver) ?? fallback;
      }

      return fallback;
    },
  });
}

function createRuntimeRequire(scope: ReturnType<typeof buildRuntimeScope>) {
  const runtimeModules: Record<string, unknown> = {
    react: withFallbackExports({
      ...React,
      default: React,
    }, RuntimeFallbackBlock),
    "framer-motion": withFallbackExports({
      ...FramerMotion,
      default: FramerMotion,
    }, RuntimeFallbackBlock),
    "@studio-freight/lenis": withFallbackExports({
      __esModule: true,
      default: RuntimeLenis,
      Lenis: RuntimeLenis,
    }, RuntimeLenis),
    "lucide-react": withFallbackExports(LucideIcons, RuntimeFallbackIcon),
    "@heroui/react": withFallbackExports({
      Accordion: RuntimeAccordion,
      AccordionItem: RuntimeAccordionItem,
      Button: RuntimeButton,
      Card: RuntimeCard,
      CardBody: RuntimeCardContent,
      CardContent: RuntimeCardContent,
      CardHeader: RuntimeCardHeader,
      CardFooter: RuntimeCardFooter,
      Chip: RuntimeBadge,
      Divider: RuntimeSeparator,
      Input: RuntimeInput,
      Textarea: RuntimeTextarea,
      Link: RuntimeFallbackBlock,
      Image: RuntimeFallbackBlock,
      Snippet: RuntimeFallbackBlock,
      Code: RuntimeFallbackBlock,
      default: RuntimeFallbackBlock,
    }, RuntimeFallbackBlock),
    "@/components/ui/card": withFallbackExports({
      Card: RuntimeCard,
      CardContent: RuntimeCardContent,
      CardHeader: RuntimeCardHeader,
      CardFooter: RuntimeCardFooter,
      CardBody: RuntimeCardContent,
      default: RuntimeCard,
    }, RuntimeFallbackBlock),
    "@/components/ui/button": withFallbackExports({
      Button: RuntimeButton,
      default: RuntimeButton,
    }, RuntimeButton),
    "@/components/ui/input": withFallbackExports({
      Input: RuntimeInput,
      default: RuntimeInput,
    }, RuntimeInput),
    "@/components/ui/textarea": withFallbackExports({
      Textarea: RuntimeTextarea,
      default: RuntimeTextarea,
    }, RuntimeTextarea),
    "@/components/ui/accordion": withFallbackExports({
      Accordion: RuntimeAccordion,
      AccordionItem: RuntimeAccordionItem,
      AccordionTrigger: RuntimeAccordionTrigger,
      AccordionContent: RuntimeAccordionContent,
      default: RuntimeAccordion,
    }, RuntimeFallbackBlock),
    "@/components/ui/badge": withFallbackExports({
      Badge: RuntimeBadge,
      default: RuntimeBadge,
    }, RuntimeBadge),
    "@/components/ui/label": withFallbackExports({
      Label: RuntimeLabel,
      default: RuntimeLabel,
    }, RuntimeLabel),
    "@/components/ui/separator": withFallbackExports({
      Separator: RuntimeSeparator,
      default: RuntimeSeparator,
    }, RuntimeSeparator),
    "@/lib/utils": withFallbackExports({
      cn,
    }, cn),
    "@runtime/scope": scope,
  };

  return (specifier: string) => {
    const mod = runtimeModules[specifier];
    if (!mod) {
      throw new Error(`Unsupported import in generated code: ${specifier}`);
    }

    return mod;
  };
}

function transpileGeneratedCode(code: string) {
  return Babel.transform(code, {
    filename: "generated-preview.tsx",
    presets: [
      ["react", { runtime: "classic" }],
      "typescript",
    ],
    plugins: ["transform-modules-commonjs"],
    sourceType: "module",
  }).code ?? code;
}

function buildRuntimeScope(onFeedbackPress: () => void) {
  return {
    Card: RuntimeCard,
    CardHeader: RuntimeCardHeader,
    CardBody: RuntimeCardContent,
    CardContent: RuntimeCardContent,
    CardFooter: RuntimeCardFooter,
    Chip,
    Divider,
    Button: RuntimeButton,
    motion,
    cn,
    ArrowRight,
    BadgeCheck,
    BriefcaseBusiness,
    Globe,
    Mail,
    MapPin,
    Phone,
    Sparkles,
    onFeedbackPress,
    Input: RuntimeInput,
    Textarea: RuntimeTextarea,
    TextField: RuntimeInput,
    TextAreaField: RuntimeTextarea,
    Accordion: HeroAccordion,
    AccordionItem: HeroAccordionItem,
    AccordionTrigger: RuntimeAccordionTrigger,
    AccordionContent: RuntimeAccordionContent,
    Badge: RuntimeBadge,
    Label: RuntimeLabel,
    Separator: RuntimeSeparator,
  };
}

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
    <PitchButton
      radius="full"
      className={cn("border px-6", inverted ? "text-white" : "text-black")}
      style={style}
      endContent={<ArrowRight className="h-4 w-4" />}
    >
      {label}
    </PitchButton>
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

function GeneratedCodeRuntime({
  code,
  preview,
  profile,
  onFeedbackPress,
}: {
  code: string;
  preview: PreviewData;
  profile: ProfileData | null;
  onFeedbackPress: () => void;
}) {
  const scope = useMemo(() => buildRuntimeScope(onFeedbackPress), [onFeedbackPress]);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  const compiled = useMemo(() => {
    try {
      const transpiledCode = transpileGeneratedCode(code);
      const runtimeRequire = createRuntimeRequire(scope);
      const factory = new Function(
        "require",
        "module",
        "exports",
        "React",
        "scope",
        `${transpiledCode}
const exportedComponent =
  module.exports?.default ??
  module.exports?.GeneratedLandingPage ??
  exports.default ??
  exports.GeneratedLandingPage ??
  (typeof GeneratedLandingPage === "function" ? GeneratedLandingPage : null);
if (typeof exportedComponent !== "function") {
  throw new Error("GeneratedLandingPage was not defined.");
}
return exportedComponent;`,
      ) as (
        requireValue: (specifier: string) => unknown,
        moduleValue: { exports: Record<string, unknown> },
        exportsValue: Record<string, unknown>,
        react: typeof React,
        scopeValue: typeof scope,
      ) => (props: {
        preview: PreviewData;
        profile: ProfileData | null;
        scope: typeof scope;
      }) => React.ReactNode;

      const runtimeModule = { exports: {} as Record<string, unknown> };
      return {
        Component: factory(runtimeRequire, runtimeModule, runtimeModule.exports, React, scope),
        error: null as string | null,
      };
    } catch (error) {
      return {
        Component: null,
        error: error instanceof Error ? error.message : "generated code failed to load.",
      };
    }
  }, [code, scope]);

  React.useEffect(() => {
    if (!containerRef.current) return;
    ensureTwindRuntime();
    const observer = observe(containerRef.current);
    applyPreviewRuntimeFixes(containerRef.current);

    const mutationObserver = new MutationObserver(() => {
      if (!containerRef.current) return;
      applyPreviewRuntimeFixes(containerRef.current);
    });
    mutationObserver.observe(containerRef.current, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "src", "srcset", "sizes"],
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [code, compiled.Component]);

  if (!compiled.Component) {
    return (
      <Card className="rounded-[28px] border border-red-200 bg-red-50/80">
        <CardBody className="gap-3 p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-red-700">generated code error</p>
          <p className="text-sm leading-6 text-red-900">
            {compiled.error ?? "we couldn't run this generated landing page yet."}
          </p>
        </CardBody>
      </Card>
    );
  }

  const GeneratedComponent = compiled.Component;
  return (
    <div ref={containerRef} className="w-full max-w-full overflow-x-hidden">
      <GeneratedComponent preview={preview} profile={profile} scope={scope} />
    </div>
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
  if (preview.generated_landing_page_code?.trim()) {
    return (
      <GeneratedCodeRuntime
        code={preview.generated_landing_page_code}
        preview={preview}
        profile={profile}
        onFeedbackPress={onFeedbackPress}
      />
    );
  }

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
    <div className={cn("w-full max-w-full overflow-x-hidden", wrapperClassName)} style={shellStyle}>
      <section
        className={cn(
          "pitch_noise-overlay overflow-hidden px-8 py-10 md:px-10 md:py-14",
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
            <PitchButton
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
            </PitchButton>
          ) : null}
        </div>
      </footer>

      {showFloatingFeedback ? (
        <PitchButton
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
        </PitchButton>
      ) : null}
    </div>
  );
}
