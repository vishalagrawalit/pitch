import type { LandingPageSchema } from "@/src/landing/engine/types";
import { normalizeSchema } from "@/src/landing/engine/schema";

type LegacyPreviewSection = {
  id?: string;
  type?: string;
  eyebrow?: string;
  headline?: string;
  body?: string;
  items?: Array<{
    title?: string;
    description?: string;
    meta?: string | null;
  }>;
};

type LegacyPreviewRecord = {
  version?: string;
  siteTitle?: string;
  industry?: string;
  designSystem?: {
    borderRadius?: "soft" | "rounded" | "sharp";
    density?: "airy" | "balanced" | "compact";
    motion?: string;
  };
  hero?: {
    headline?: string;
    subheadline?: string;
    primaryCta?: string;
    secondaryCta?: string | null;
  };
  sections?: LegacyPreviewSection[];
  contact?: {
    address?: string | null;
    phone?: string | null;
  };
  notes?: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function inferDesign(record: LegacyPreviewRecord): LandingPageSchema["theme"]["designPrinciple"] {
  if (record.designSystem?.borderRadius === "sharp") return "bold";
  if (record.designSystem?.density === "airy") return "luxury";
  return "editorial";
}

function inferMotion(record: LegacyPreviewRecord): LandingPageSchema["theme"]["motionPrinciple"] {
  const motion = record.designSystem?.motion?.toLowerCase() ?? "";
  if (motion.includes("cinematic")) return "cinematic";
  if (motion.includes("calm")) return "subtle";
  if (motion.includes("minimal")) return "none";
  if (motion.includes("crisp")) return "expressive";
  return "smooth";
}

export function previewRecordToSchema(value: unknown): LandingPageSchema | null {
  if (!isRecord(value)) return null;

  if ("meta" in value && "hero" in value && "sections" in value) {
    return normalizeSchema(value);
  }

  const legacy = value as LegacyPreviewRecord;
  if (legacy.version !== "v2" || !legacy.hero) return null;

  return normalizeSchema({
    meta: {
      title: legacy.siteTitle ?? "Generated landing page",
    },
    company: {
      name: legacy.siteTitle ?? "Business",
      category: legacy.industry,
      address: legacy.contact?.address ?? undefined,
      phone: legacy.contact?.phone ?? undefined,
    },
    theme: {
      preset: "startupPitch",
      designPrinciple: inferDesign(legacy),
      motionPrinciple: inferMotion(legacy),
    },
    hero: {
      headline: legacy.hero.headline,
      subheadline: legacy.hero.subheadline,
      primaryCta: legacy.hero.primaryCta
        ? { label: legacy.hero.primaryCta, target: "#contact" }
        : undefined,
      secondaryCta: legacy.hero.secondaryCta
        ? { label: legacy.hero.secondaryCta, target: "#services" }
        : undefined,
      variant: "split",
    },
    sections: (legacy.sections ?? [])
      .map((section) => {
        if (section.type === "services") {
          return {
            type: "services",
            id: section.id,
            eyebrow: section.eyebrow,
            headline: section.headline,
            body: section.body,
            items: (section.items ?? []).map((item) => ({
              name: item.title ?? "Service",
              description: item.description ?? "",
              highlight: item.meta ?? undefined,
            })),
          };
        }

        if (section.type === "testimonials") {
          return {
            type: "reviews",
            id: section.id,
            eyebrow: section.eyebrow,
            headline: section.headline,
            body: section.body,
            items: (section.items ?? []).map((item) => ({
              quote: item.description ?? "",
              author: item.title ?? "Client",
              role: item.meta ?? undefined,
            })),
          };
        }

        if (section.type === "gallery") {
          return {
            type: "gallery",
            id: section.id,
            eyebrow: section.eyebrow,
            headline: section.headline,
            body: section.body,
            images: (section.items ?? []).map((item) => ({
              alt: item.title ?? "Gallery image",
              caption: item.description ?? undefined,
            })),
          };
        }

        if (section.type === "contact") {
          return {
            type: "contact",
            id: section.id,
            eyebrow: section.eyebrow,
            headline: section.headline,
            body: section.body,
            fields: [
              legacy.contact?.address && { label: "Address", value: legacy.contact.address },
              legacy.contact?.phone && { label: "Phone", value: legacy.contact.phone },
            ].filter(Boolean),
            primaryCta: { label: "Get in touch", target: "#footer" },
          };
        }

        if (section.type === "stats") {
          return {
            type: "snapshot",
            id: section.id,
            eyebrow: section.eyebrow,
            headline: section.headline,
            body: section.body,
            items: (section.items ?? []).map((item) => ({
              label: item.title ?? "Stat",
              value: item.description ?? "",
            })),
          };
        }

        return {
          type: "pillars",
          id: section.id,
          eyebrow: section.eyebrow,
          headline: section.headline,
          body: section.body,
          items: (section.items ?? []).map((item) => ({
            title: item.title ?? "Point",
            description: item.description ?? "",
          })),
        };
      })
      .filter(Boolean),
    footer: {
      contact: {
        address: legacy.contact?.address ?? undefined,
        phone: legacy.contact?.phone ?? undefined,
      },
    },
    missingData: legacy.notes ?? [],
  });
}
