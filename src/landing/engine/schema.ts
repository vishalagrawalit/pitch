import { z } from "zod";

import type {
  CTA,
  ContactSection,
  FAQItem,
  GalleryImage,
  HoursItem,
  LandingPageSchema,
  NavigationItem,
  PillarItem,
  ReviewItem,
  Section,
  ServiceItem,
  SnapshotItem,
} from "@/src/landing/engine/types";
import { slugify } from "@/lib/utils";

const designPrincipleZod = z.enum([
  "minimal",
  "luxury",
  "editorial",
  "clinical",
  "bold",
  "playful",
  "futuristic",
]);

const motionPrincipleZod = z.enum([
  "none",
  "subtle",
  "smooth",
  "expressive",
  "cinematic",
]);

const ctaZod = z.object({
  label: z.string().min(1),
  target: z.string().min(1),
  intent: z.enum(["primary", "secondary", "ghost"]).optional(),
});

const colorTokensZod = z.object({
  canvas: z.string(),
  canvasAlt: z.string(),
  surface: z.string(),
  surfaceElevated: z.string(),
  ink: z.string(),
  inkMuted: z.string(),
  accent: z.string(),
  accentSoft: z.string(),
  border: z.string(),
  spotlight: z.string(),
});

const typographyTokensZod = z.object({
  displayFamily: z.string(),
  headingFamily: z.string(),
  bodyFamily: z.string(),
  labelFamily: z.string(),
  heroSize: z.string(),
  sectionTitleSize: z.string(),
  bodySize: z.string(),
  labelSize: z.string(),
  heroLineHeight: z.string(),
  sectionLineHeight: z.string(),
  bodyLineHeight: z.string(),
});

const navigationItemZod = z.object({
  label: z.string().min(1),
  target: z.string().min(1),
});

const serviceItemZod = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  highlight: z.string().optional(),
});

const pillarItemZod = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});

const faqItemZod = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

const reviewItemZod = z.object({
  quote: z.string().min(1),
  author: z.string().min(1),
  role: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
});

const hoursItemZod = z.object({
  day: z.string().min(1),
  hours: z.string().min(1),
});

const snapshotItemZod = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

const contactFieldZod = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

const galleryImageZod = z.object({
  src: z.string().optional(),
  alt: z.string().min(1),
  caption: z.string().optional(),
});

const baseSectionZod = z.object({
  id: z.string().optional(),
  eyebrow: z.string().optional(),
  headline: z.string().optional(),
  body: z.string().optional(),
  variant: z.string().optional(),
});

const servicesSectionZod = baseSectionZod.extend({
  type: z.literal("services"),
  items: z.array(serviceItemZod).default([]),
});

const pillarsSectionZod = baseSectionZod.extend({
  type: z.literal("pillars"),
  items: z.array(pillarItemZod).default([]),
});

const faqSectionZod = baseSectionZod.extend({
  type: z.literal("faq"),
  items: z.array(faqItemZod).default([]),
});

const reviewsSectionZod = baseSectionZod.extend({
  type: z.literal("reviews"),
  items: z.array(reviewItemZod).default([]),
});

const hoursSectionZod = baseSectionZod.extend({
  type: z.literal("hours"),
  items: z.array(hoursItemZod).default([]),
});

const snapshotSectionZod = baseSectionZod.extend({
  type: z.literal("snapshot"),
  items: z.array(snapshotItemZod).default([]),
});

const contactSectionZod = baseSectionZod.extend({
  type: z.literal("contact"),
  primaryCta: ctaZod.optional(),
  secondaryCta: ctaZod.optional(),
  fields: z.array(contactFieldZod).optional(),
});

const gallerySectionZod = baseSectionZod.extend({
  type: z.literal("gallery"),
  images: z.array(galleryImageZod).default([]),
});

const sectionZod = z.discriminatedUnion("type", [
  servicesSectionZod,
  pillarsSectionZod,
  faqSectionZod,
  reviewsSectionZod,
  hoursSectionZod,
  snapshotSectionZod,
  contactSectionZod,
  gallerySectionZod,
]);

export const landingPageSchemaZod = z.object({
  meta: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
  }),
  company: z.object({
    name: z.string().min(1),
    category: z.string().optional(),
    address: z.string().optional(),
    phone: z.string().optional(),
    rating: z.number().min(0).max(5).optional(),
    reviewCount: z.number().int().nonnegative().optional(),
  }),
  theme: z.object({
    preset: z.string().optional(),
    designPrinciple: designPrincipleZod.default("minimal"),
    motionPrinciple: motionPrincipleZod.default("subtle"),
    overrides: z
      .object({
        colors: colorTokensZod.partial().optional(),
        typography: typographyTokensZod.partial().optional(),
        sectionVariants: z.record(z.string(), z.string()).optional(),
      })
      .optional(),
  }),
  navigation: z
    .object({
      items: z.array(navigationItemZod).default([]),
    })
    .optional(),
  hero: z.object({
    headline: z.string().min(1),
    subheadline: z.string().optional(),
    primaryCta: ctaZod.optional(),
    secondaryCta: ctaZod.optional(),
    variant: z.enum(["split", "centered"]).optional(),
  }),
  sections: z.array(sectionZod).default([]),
  footer: z
    .object({
      contact: z
        .object({
          address: z.string().optional(),
          phone: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  missingData: z.array(z.string()).optional(),
});

type AnyRecord = Record<string, unknown>;

function isRecord(value: unknown): value is AnyRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => readString(item)).filter(Boolean);
}

function normalizeCTA(value: unknown, fallbackLabel: string, fallbackTarget = "#contact"): CTA | undefined {
  if (typeof value === "string" && value.trim()) {
    return { label: value.trim(), target: fallbackTarget };
  }

  if (!isRecord(value)) return undefined;

  const label = readString(value.label, fallbackLabel);
  const target = readString(value.target, fallbackTarget);
  const intent = value.intent;

  return {
    label,
    target,
    intent: intent === "primary" || intent === "secondary" || intent === "ghost" ? intent : undefined,
  };
}

function normalizeNavigationItems(value: unknown): NavigationItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!isRecord(item)) return null;
      const label = readString(item.label);
      const target = readString(item.target, label ? `#${slugify(label)}` : "#");
      if (!label) return null;
      return { label, target };
    })
    .filter((item): item is NavigationItem => Boolean(item));
}

function normalizeServices(value: unknown): ServiceItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<ServiceItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const name = readString(item.name || item.title);
      const description = readString(item.description || item.body);
      if (!name || !description) return null;
      return {
        name,
        description,
        highlight: readString(item.highlight || item.meta) || undefined,
      };
    });
  return items.filter((item): item is ServiceItem => item !== null);
}

function normalizePillars(value: unknown): PillarItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<PillarItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const title = readString(item.title);
      const description = readString(item.description || item.body);
      if (!title || !description) return null;
      return { title, description };
    });
  return items.filter((item): item is PillarItem => item !== null);
}

function normalizeFaqItems(value: unknown): FAQItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<FAQItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const question = readString(item.question || item.title);
      const answer = readString(item.answer || item.description || item.body);
      if (!question || !answer) return null;
      return { question, answer };
    });
  return items.filter((item): item is FAQItem => item !== null);
}

function normalizeReviewItems(value: unknown): ReviewItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<ReviewItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const quote = readString(item.quote || item.description || item.body);
      const author = readString(item.author || item.title);
      if (!quote || !author) return null;
      return {
        quote,
        author,
        role: readString(item.role || item.meta) || undefined,
        rating: readNumber(item.rating),
      };
    });
  return items.filter((item): item is ReviewItem => item !== null);
}

function normalizeHoursItems(value: unknown): HoursItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<HoursItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const day = readString(item.day || item.title);
      const hours = readString(item.hours || item.description || item.value);
      if (!day || !hours) return null;
      return { day, hours };
    });
  return items.filter((item): item is HoursItem => item !== null);
}

function normalizeSnapshotItems(value: unknown): SnapshotItem[] {
  if (!Array.isArray(value)) return [];
  const items: Array<SnapshotItem | null> = value
    .map((item) => {
      if (!isRecord(item)) return null;
      const label = readString(item.label || item.title);
      const valueText = readString(item.value || item.description || item.body);
      if (!label || !valueText) return null;
      return { label, value: valueText };
    });
  return items.filter((item): item is SnapshotItem => item !== null);
}

function normalizeGallery(value: unknown): GalleryImage[] {
  if (!Array.isArray(value)) return [];
  const items: Array<GalleryImage | null> = value
    .map((item, index) => {
      if (typeof item === "string" && item.trim()) {
        return { src: item.trim(), alt: `Gallery image ${index + 1}` };
      }
      if (!isRecord(item)) return null;
      const alt = readString(item.alt || item.caption, `Gallery image ${index + 1}`);
      return {
        src: readString(item.src || item.url) || undefined,
        alt,
        caption: readString(item.caption) || undefined,
      };
    });
  return items.filter((item): item is GalleryImage => item !== null);
}

function normalizeSectionVariants(value: unknown): Partial<Record<string, string>> | undefined {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => {
      return typeof entry[1] === "string" && entry[1].trim().length > 0;
    }),
  );
}

function normalizeContactSection(value: unknown): ContactSection {
  const section = isRecord(value) ? value : {};
  const fields = [
    readString(section.address) && { label: "Address", value: readString(section.address) },
    readString(section.phone) && { label: "Phone", value: readString(section.phone) },
    readString(section.email) && { label: "Email", value: readString(section.email) },
  ].filter((item): item is { label: string; value: string } => Boolean(item));

  return {
    type: "contact",
    id: readString(section.id, "contact"),
    eyebrow: readString(section.eyebrow, "Contact"),
    headline: readString(section.headline, "Ready when you are"),
    body: readString(
      section.body,
      "Reach out for availability, next steps, and a tailored recommendation.",
    ),
    variant: readString(section.variant) || undefined,
    primaryCta: normalizeCTA(section.primaryCta, "Start a conversation"),
    secondaryCta: normalizeCTA(section.secondaryCta, "Call now", "#footer"),
    fields,
  };
}

function normalizeSection(value: unknown, index: number): Section | null {
  if (!isRecord(value)) return null;

  const type = readString(value.type) as Section["type"];
  const base = {
    id: readString(value.id, `${type || "section"}-${index + 1}`),
    eyebrow: readString(value.eyebrow) || undefined,
    headline: readString(value.headline) || undefined,
    body: readString(value.body) || undefined,
    variant: readString(value.variant) || undefined,
  };

  switch (type) {
    case "services":
      return { ...base, type, items: normalizeServices(value.items) };
    case "pillars":
      return { ...base, type, items: normalizePillars(value.items) };
    case "faq":
      return { ...base, type, items: normalizeFaqItems(value.items) };
    case "reviews":
      return { ...base, type, items: normalizeReviewItems(value.items) };
    case "hours":
      return { ...base, type, items: normalizeHoursItems(value.items) };
    case "snapshot":
      return { ...base, type, items: normalizeSnapshotItems(value.items) };
    case "contact":
      return { ...normalizeContactSection(value), ...base };
    case "gallery":
      return { ...base, type, images: normalizeGallery(value.images || value.items) };
    default:
      return null;
  }
}

function buildNavigationFromSections(sections: Section[]) {
  const labels: Record<Section["type"], string> = {
    services: "Services",
    pillars: "Why choose us",
    faq: "FAQ",
    reviews: "Reviews",
    hours: "Hours",
    snapshot: "Snapshot",
    contact: "Contact",
    gallery: "Gallery",
  };

  return sections.map((section) => ({
    label: section.headline || labels[section.type],
    target: `#${section.id || slugify(labels[section.type])}`,
  }));
}

function deriveMissingData(schema: LandingPageSchema) {
  const missing = new Set(schema.missingData ?? []);
  const gallery = schema.sections.find((section) => section.type === "gallery");
  const reviews = schema.sections.find((section) => section.type === "reviews");
  const services = schema.sections.find((section) => section.type === "services");
  const hasBookingCta = [
    schema.hero.primaryCta?.label,
    schema.hero.secondaryCta?.label,
    ...schema.sections.flatMap((section) =>
      section.type === "contact"
        ? [section.primaryCta?.label, section.secondaryCta?.label]
        : [],
    ),
  ]
    .filter(Boolean)
    .some((label) => /(book|schedule|consult|reserve|start)/i.test(label ?? ""));

  if (!gallery || gallery.images.length === 0) missing.add("images");
  if (!reviews || reviews.items.length === 0) missing.add("reviews");
  if (
    !services ||
    !services.items.some((item) => /[$0-9]/.test(item.highlight ?? ""))
  ) {
    missing.add("pricing");
  }
  if (!hasBookingCta) missing.add("booking");

  return Array.from(missing);
}

function defaultHeadline(name: string, category?: string) {
  if (category) return `${name} helps ${category.toLowerCase()} clients feel confident from the first click.`;
  return `${name} makes the first impression feel clear, modern, and easy to trust.`;
}

export function normalizeSchema(input: unknown): LandingPageSchema {
  const source = isRecord(input) ? input : {};
  const companySource = isRecord(source.company) ? source.company : {};
  const themeSource = isRecord(source.theme) ? source.theme : {};
  const heroSource = isRecord(source.hero) ? source.hero : {};
  const footerSource = isRecord(source.footer) ? source.footer : {};
  const footerContact = isRecord(footerSource.contact) ? footerSource.contact : {};
  const navigationSource = isRecord(source.navigation) ? source.navigation : {};
  const companyName = readString(companySource.name, "New business");
  const category = readString(companySource.category);

  const sections = Array.isArray(source.sections)
    ? source.sections
        .map((section, index) => normalizeSection(section, index))
        .filter((section): section is Section => Boolean(section))
    : [];

  const normalized: LandingPageSchema = {
    meta: {
      title: readString(isRecord(source.meta) ? source.meta.title : undefined, companyName),
      description:
        readString(isRecord(source.meta) ? source.meta.description : undefined) || undefined,
    },
    company: {
      name: companyName,
      category: category || undefined,
      address: readString(companySource.address) || undefined,
      phone: readString(companySource.phone) || undefined,
      rating: readNumber(companySource.rating),
      reviewCount: readNumber(companySource.reviewCount),
    },
    theme: {
      preset: readString(themeSource.preset) || undefined,
      designPrinciple:
        designPrincipleZod.safeParse(themeSource.designPrinciple).data ?? "minimal",
      motionPrinciple:
        motionPrincipleZod.safeParse(themeSource.motionPrinciple).data ?? "subtle",
      overrides: {
        colors: isRecord(themeSource.overrides) && isRecord(themeSource.overrides.colors)
          ? themeSource.overrides.colors
          : undefined,
        typography: isRecord(themeSource.overrides) && isRecord(themeSource.overrides.typography)
          ? themeSource.overrides.typography
          : undefined,
        sectionVariants: isRecord(themeSource.overrides)
          ? normalizeSectionVariants(themeSource.overrides.sectionVariants)
          : undefined,
      },
    },
    navigation: {
      items:
        normalizeNavigationItems(navigationSource.items).length > 0
          ? normalizeNavigationItems(navigationSource.items)
          : buildNavigationFromSections(sections),
    },
    hero: {
      headline: readString(heroSource.headline, defaultHeadline(companyName, category || undefined)),
      subheadline: readString(heroSource.subheadline) || undefined,
      primaryCta: normalizeCTA(heroSource.primaryCta, "Book a consultation"),
      secondaryCta: normalizeCTA(heroSource.secondaryCta, "Explore services", "#services"),
      variant:
        heroSource.variant === "centered" || heroSource.variant === "split"
          ? heroSource.variant
          : "split",
    },
    sections,
    footer: {
      contact: {
        address:
          readString(footerContact.address) ||
          readString(companySource.address) ||
          undefined,
        phone:
          readString(footerContact.phone) ||
          readString(companySource.phone) ||
          undefined,
      },
    },
    missingData: readStringArray(source.missingData),
  };

  normalized.missingData = deriveMissingData(normalized);
  return landingPageSchemaZod.parse(normalized);
}

export function isLandingPageSchema(value: unknown) {
  return landingPageSchemaZod.safeParse(value).success;
}
