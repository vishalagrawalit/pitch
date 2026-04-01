import type {
  CreativeBrief,
  DesignPrinciple,
  ExtractedFacts,
  LandingPageSchema,
  MotionPrinciple,
} from "@/src/landing/engine/types";

export type MockScrapedWebsite = {
  website: string;
  companyName: string;
  category: string;
  location?: string;
  phone?: string;
  summary: string;
  differentiators: string[];
  services: string[];
  reviews?: Array<{
    quote: string;
    author: string;
    role?: string;
    rating?: number;
  }>;
  faq?: Array<{
    question: string;
    answer: string;
  }>;
  hours?: Array<{
    day: string;
    hours: string;
  }>;
  gallery?: Array<{
    src?: string;
    alt: string;
    caption?: string;
  }>;
  rating?: number;
  reviewCount?: number;
  preset: LandingPageSchema["theme"]["preset"];
};

export function extractFacts(site: MockScrapedWebsite): ExtractedFacts {
  return {
    website: site.website,
    companyName: site.companyName,
    category: site.category,
    location: site.location,
    phone: site.phone,
    summary: site.summary,
    differentiators: site.differentiators,
    services: site.services,
    reviews: site.reviews ?? [],
    faq: site.faq ?? [],
    hours: site.hours ?? [],
    gallery: site.gallery ?? [],
    rating: site.rating,
    reviewCount: site.reviewCount,
    missingData: [
      ...(site.reviews?.length ? [] : ["reviews"]),
      ...(site.gallery?.length ? [] : ["images"]),
      ...(site.services.some((item) => /[$0-9]/.test(item)) ? [] : ["pricing"]),
      ...(site.phone ? [] : ["booking"]),
    ],
  };
}

export function buildCreativeBrief(facts: ExtractedFacts): CreativeBrief {
  return {
    brandAngle: `${facts.companyName} should feel credible, modern, and specific to ${facts.category.toLowerCase()} buyers.`,
    audience:
      facts.category.toLowerCase().includes("barber")
        ? "Style-conscious locals looking for a dependable appointment."
        : facts.category.toLowerCase().includes("dental")
          ? "Patients who want clarity, calm, and immediate trust."
          : "Visitors deciding whether this business is worth the next click.",
    promise: facts.summary,
    voice:
      facts.category.toLowerCase().includes("dental")
        ? "clear, reassuring, polished"
        : facts.category.toLowerCase().includes("barber")
          ? "elevated, confident, warm"
          : "sharp, modern, momentum-building",
    visualDirection: `Use a ${facts.category.toLowerCase()}-appropriate system with structured sections and strong CTA placement.`,
    sectionPlan: ["services", "pillars", "reviews", "faq", "contact"],
  };
}

export function mapToSchema({
  facts,
  creativeBrief,
  designPrinciple,
  motionPrinciple,
  preset,
}: {
  facts: ExtractedFacts;
  creativeBrief: CreativeBrief;
  designPrinciple: DesignPrinciple;
  motionPrinciple: MotionPrinciple;
  preset: LandingPageSchema["theme"]["preset"];
}): LandingPageSchema {
  return {
    meta: {
      title: `${facts.companyName} landing page`,
      description: creativeBrief.promise,
    },
    company: {
      name: facts.companyName,
      category: facts.category,
      address: facts.location,
      phone: facts.phone,
      rating: facts.rating,
      reviewCount: facts.reviewCount,
    },
    theme: {
      preset,
      designPrinciple,
      motionPrinciple,
    },
    navigation: {
      items: [
        { label: "Services", target: "#services" },
        { label: "Why us", target: "#pillars" },
        { label: "Reviews", target: "#reviews" },
        { label: "FAQ", target: "#faq" },
        { label: "Contact", target: "#contact" },
      ],
    },
    hero: {
      headline: `${facts.companyName} turns first impressions into booked conversations.`,
      subheadline: creativeBrief.brandAngle,
      primaryCta: {
        label: facts.phone ? "Book now" : "Start here",
        target: "#contact",
      },
      secondaryCta: {
        label: "Explore services",
        target: "#services",
      },
      variant: facts.category.toLowerCase().includes("dental") ? "centered" : "split",
    },
    sections: [
      {
        type: "snapshot",
        id: "snapshot",
        eyebrow: "At a glance",
        headline: "Structured facts from the source site",
        items: [
          { label: "Category", value: facts.category },
          { label: "Rating", value: facts.rating ? `${facts.rating.toFixed(1)} / 5` : "Pending" },
          { label: "Reviews", value: facts.reviewCount ? `${facts.reviewCount}+` : "Pending" },
        ],
      },
      {
        type: "services",
        id: "services",
        eyebrow: "Services",
        headline: "The offer stack stays reusable and easy to tune",
        body: creativeBrief.promise,
        items: facts.services.map((service) => ({
          name: service,
          description: `${service} gets a structured card instead of bespoke JSX generation.`,
        })),
      },
      {
        type: "pillars",
        id: "pillars",
        eyebrow: "Why this works",
        headline: "Design and motion now come from theme resolution",
        body: creativeBrief.visualDirection,
        items: facts.differentiators.map((item) => ({
          title: item,
          description: `${item} can now render consistently across brands with shared components.`,
        })),
      },
      {
        type: "reviews",
        id: "reviews",
        eyebrow: "Reviews",
        headline: "Social proof renders when we have it and degrades gracefully when we don’t",
        items: facts.reviews,
      },
      {
        type: "faq",
        id: "faq",
        eyebrow: "FAQ",
        headline: "The answers stay structured and easy to validate",
        items: facts.faq,
      },
      {
        type: "hours",
        id: "hours",
        eyebrow: "Hours",
        headline: "Availability from extracted facts",
        items: facts.hours,
      },
      {
        type: "gallery",
        id: "gallery",
        eyebrow: "Gallery",
        headline: "Imagery can be swapped without touching React code",
        images: facts.gallery,
      },
      {
        type: "contact",
        id: "contact",
        eyebrow: "Contact",
        headline: "Ready to move the visitor into action",
        body: "The contact block reads from schema and keeps the CTA stable across theme changes.",
        primaryCta: {
          label: facts.phone ? "Call now" : "Request details",
          target: "#footer",
        },
        fields: [
          facts.location ? { label: "Address", value: facts.location } : null,
          facts.phone ? { label: "Phone", value: facts.phone } : null,
        ].filter((item): item is NonNullable<typeof item> => Boolean(item)),
      },
    ],
    footer: {
      contact: {
        address: facts.location,
        phone: facts.phone,
      },
    },
    missingData: facts.missingData,
  };
}
