export type ProcessedPitchSchema = {
  industry: string;
  recommendedTemplate:
    | "corporate-classic"
    | "modern-professional"
    | "bold-starter"
    | "elegant-minimal"
    | "warm-friendly";
  confidence: number;
  hero_headline: string;
  hero_subheadline: string;
  about_summary: string;
  services: Array<{
    title: string;
    description: string;
  }>;
  testimonials: Array<{
    quote: string;
    author: string;
  }>;
  contact: {
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  imageSuggestions: {
    hero: string | null;
    gallery: string[];
    logo: string | null;
  };
  notes: string[];
};

export const processedPitchSchema = {
  name: "pitch_processed_content",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      industry: { type: "string" },
      recommendedTemplate: {
        type: "string",
        enum: [
          "corporate-classic",
          "modern-professional",
          "bold-starter",
          "elegant-minimal",
          "warm-friendly",
        ],
      },
      confidence: { type: "number" },
      hero_headline: { type: "string" },
      hero_subheadline: { type: "string" },
      about_summary: { type: "string" },
      services: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string" },
            description: { type: "string" },
          },
          required: ["title", "description"],
        },
      },
      testimonials: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            quote: { type: "string" },
            author: { type: "string" },
          },
          required: ["quote", "author"],
        },
      },
      contact: {
        type: "object",
        additionalProperties: false,
        properties: {
          email: { type: ["string", "null"] },
          phone: { type: ["string", "null"] },
          address: { type: ["string", "null"] },
        },
        required: ["email", "phone", "address"],
      },
      imageSuggestions: {
        type: "object",
        additionalProperties: false,
        properties: {
          hero: { type: ["string", "null"] },
          gallery: {
            type: "array",
            items: { type: "string" },
          },
          logo: { type: ["string", "null"] },
        },
        required: ["hero", "gallery", "logo"],
      },
      notes: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: [
      "industry",
      "recommendedTemplate",
      "confidence",
      "hero_headline",
      "hero_subheadline",
      "about_summary",
      "services",
      "testimonials",
      "contact",
      "imageSuggestions",
      "notes",
    ],
  },
} as const;

export const templateGuide = [
  {
    id: "corporate-classic",
    bestFor: "law firms, accountants, serious B2B brands, professional services",
  },
  {
    id: "modern-professional",
    bestFor: "SaaS, startups, tech-forward agencies, product companies",
  },
  {
    id: "bold-starter",
    bestFor: "creative studios, design agencies, freelancers, energetic brands",
  },
  {
    id: "elegant-minimal",
    bestFor: "architecture, luxury, hospitality, fashion, editorial brands",
  },
  {
    id: "warm-friendly",
    bestFor: "cafes, salons, local services, community-first businesses",
  },
] as const;
