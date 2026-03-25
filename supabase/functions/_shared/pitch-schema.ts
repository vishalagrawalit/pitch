export type ProcessedPitchSchema = {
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
  sections: Array<{
    id: string;
    type:
      | "story"
      | "services"
      | "gallery"
      | "testimonials"
      | "stats"
      | "process"
      | "contact"
      | "cta";
    eyebrow: string;
    headline: string;
    body: string;
    variant: string;
    items: Array<{
      title: string;
      description: string;
      meta: string | null;
    }>;
  }>;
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

export const processedPitchSchema = {
  name: "pitch_generated_landing_page",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      version: {
        type: "string",
        enum: ["v2"],
      },
      siteTitle: { type: "string" },
      industry: { type: "string" },
      confidence: { type: "number" },
      designSystem: {
        type: "object",
        additionalProperties: false,
        properties: {
          voice: { type: "string" },
          atmosphere: { type: "string" },
          layoutStyle: {
            type: "string",
            enum: ["editorial", "immersive", "split", "stacked", "mosaic"],
          },
          density: {
            type: "string",
            enum: ["airy", "balanced", "compact"],
          },
          borderRadius: {
            type: "string",
            enum: ["soft", "rounded", "sharp"],
          },
          palette: {
            type: "object",
            additionalProperties: false,
            properties: {
              background: { type: "string" },
              foreground: { type: "string" },
              accent: { type: "string" },
              accentSoft: { type: "string" },
              surface: { type: "string" },
              surfaceAlt: { type: "string" },
              border: { type: "string" },
            },
            required: [
              "background",
              "foreground",
              "accent",
              "accentSoft",
              "surface",
              "surfaceAlt",
              "border",
            ],
          },
          typography: {
            type: "object",
            additionalProperties: false,
            properties: {
              headingFontId: { type: ["string", "null"] },
              headingFontName: { type: ["string", "null"] },
              bodyFontId: { type: ["string", "null"] },
              bodyFontName: { type: ["string", "null"] },
              headingScale: {
                type: "string",
                enum: ["display", "headline", "editorial"],
              },
            },
            required: [
              "headingFontId",
              "headingFontName",
              "bodyFontId",
              "bodyFontName",
              "headingScale",
            ],
          },
          motion: { type: "string" },
        },
        required: [
          "voice",
          "atmosphere",
          "layoutStyle",
          "density",
          "borderRadius",
          "palette",
          "typography",
          "motion",
        ],
      },
      hero: {
        type: "object",
        additionalProperties: false,
        properties: {
          eyebrow: { type: "string" },
          headline: { type: "string" },
          subheadline: { type: "string" },
          primaryCta: { type: "string" },
          secondaryCta: { type: ["string", "null"] },
          proofPoints: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "eyebrow",
          "headline",
          "subheadline",
          "primaryCta",
          "secondaryCta",
          "proofPoints",
        ],
      },
      sections: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            id: { type: "string" },
            type: {
              type: "string",
              enum: [
                "story",
                "services",
                "gallery",
                "testimonials",
                "stats",
                "process",
                "contact",
                "cta",
              ],
            },
            eyebrow: { type: "string" },
            headline: { type: "string" },
            body: { type: "string" },
            variant: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  meta: { type: ["string", "null"] },
                },
                required: ["title", "description", "meta"],
              },
            },
          },
          required: ["id", "type", "eyebrow", "headline", "body", "variant", "items"],
        },
      },
      contact: {
        type: "object",
        additionalProperties: false,
        properties: {
          email: { type: ["string", "null"] },
          phone: { type: ["string", "null"] },
          address: { type: ["string", "null"] },
          ctaLabel: { type: "string" },
        },
        required: ["email", "phone", "address", "ctaLabel"],
      },
      footer: {
        type: "object",
        additionalProperties: false,
        properties: {
          note: { type: "string" },
          cta: { type: ["string", "null"] },
        },
        required: ["note", "cta"],
      },
      notes: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: [
      "version",
      "siteTitle",
      "industry",
      "confidence",
      "designSystem",
      "hero",
      "sections",
      "contact",
      "footer",
      "notes",
    ],
  },
} as const;
