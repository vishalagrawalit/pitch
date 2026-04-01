export type LandingPageLayoutFamily =
  | "editorial-reveal"
  | "immersive-split"
  | "gallery-mosaic"
  | "luxury-stack";

export type LandingPageTone = "calm" | "bold" | "editorial" | "warm";

export type LandingPageConfig = {
  version: "v3";
  company: {
    name: string;
    location: string | null;
    industry: string;
    tagline: string | null;
  };
  design: {
    philosophy: string;
    paletteName: string | null;
    colors: string[];
    typography: {
      headingFontId: string | null;
      headingFontName: string | null;
      bodyFontId: string | null;
      bodyFontName: string | null;
    };
    motion: {
      name: string;
      style: "minimal" | "calm" | "cinematic" | "crisp";
    };
    cursor: {
      name: string;
      description: string | null;
    };
    tone: LandingPageTone;
  };
  layout: {
    family: LandingPageLayoutFamily;
    density: "airy" | "balanced" | "compact";
    contrastMode: "dark-first" | "light-first";
    sectionOrder: string[];
    heroVariant: "floating-panel" | "split-story" | "stacked-marquee";
    serviceVariant: "staggered-feature" | "mosaic-cards" | "quiet-grid";
    narrativeVariant: "editorial-panels" | "timeline-panels";
  };
  hero: {
    eyebrow: string;
    headline: string;
    supportingText: string;
    primaryCta: string;
    secondaryCta: string | null;
    utilityItems: string[];
    floatingCardTitle: string;
    floatingCardItems: string[];
  };
  services: {
    eyebrow: string;
    headline: string;
    body: string;
    featured: Array<{ title: string; description: string }>;
    standard: Array<{ title: string; description: string }>;
    tags: string[];
  };
  narrative: {
    eyebrow: string;
    headline: string;
    body: string;
    panels: Array<{ title: string; body: string; note?: string | null }>;
  };
  principles: {
    eyebrow: string;
    headline: string;
    body: string;
    items: Array<{ title: string; body: string }>;
  };
  philosophy: {
    eyebrow: string;
    headline: string;
    quote: string | null;
    body: string;
    pillars: Array<{ title: string; body: string }>;
  };
  contact: {
    eyebrow: string;
    headline: string;
    body: string;
    primaryCta: string;
    secondaryCta: string | null;
    phone: string | null;
    hours: string[];
    location: string | null;
    note: string | null;
  };
  footer: {
    note: string;
    links: string[];
  };
  motifs: {
    concept: string;
    accents: string[];
  };
};
