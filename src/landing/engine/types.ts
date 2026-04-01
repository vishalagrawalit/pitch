export type DesignPrinciple =
  | "minimal"
  | "luxury"
  | "editorial"
  | "clinical"
  | "bold"
  | "playful"
  | "futuristic";

export type MotionPrinciple =
  | "none"
  | "subtle"
  | "smooth"
  | "expressive"
  | "cinematic";

export type LandingThemePresetName =
  | "luxuryBarber"
  | "clinicalDental"
  | "startupPitch";

export type CTA = {
  label: string;
  target: string;
  intent?: "primary" | "secondary" | "ghost";
};

export type ColorTokens = {
  canvas: string;
  canvasAlt: string;
  surface: string;
  surfaceElevated: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentSoft: string;
  border: string;
  spotlight: string;
};

export type TypographyTokens = {
  displayFamily: string;
  headingFamily: string;
  bodyFamily: string;
  labelFamily: string;
  heroSize: string;
  sectionTitleSize: string;
  bodySize: string;
  labelSize: string;
  heroLineHeight: string;
  sectionLineHeight: string;
  bodyLineHeight: string;
};

export type ThemeOverrides = {
  colors?: Partial<ColorTokens>;
  typography?: Partial<TypographyTokens>;
  sectionVariants?: Partial<Record<string, string>>;
};

export type LandingPageThemeInput = {
  preset?: LandingThemePresetName | string;
  designPrinciple: DesignPrinciple;
  motionPrinciple: MotionPrinciple;
  overrides?: ThemeOverrides;
};

export type NavigationItem = {
  label: string;
  target: string;
};

export type ServiceItem = {
  name: string;
  description: string;
  highlight?: string;
};

export type PillarItem = {
  title: string;
  description: string;
};

export type FAQItem = {
  question: string;
  answer: string;
};

export type ReviewItem = {
  quote: string;
  author: string;
  role?: string;
  rating?: number;
};

export type HoursItem = {
  day: string;
  hours: string;
};

export type SnapshotItem = {
  label: string;
  value: string;
};

export type ContactField = {
  label: string;
  value: string;
};

export type GalleryImage = {
  src?: string;
  alt: string;
  caption?: string;
};

type BaseSection = {
  id?: string;
  eyebrow?: string;
  headline?: string;
  body?: string;
  variant?: string;
};

export type ServicesSection = BaseSection & {
  type: "services";
  items: ServiceItem[];
};

export type PillarsSection = BaseSection & {
  type: "pillars";
  items: PillarItem[];
};

export type FAQSection = BaseSection & {
  type: "faq";
  items: FAQItem[];
};

export type ReviewsSection = BaseSection & {
  type: "reviews";
  items: ReviewItem[];
};

export type HoursSection = BaseSection & {
  type: "hours";
  items: HoursItem[];
};

export type SnapshotSection = BaseSection & {
  type: "snapshot";
  items: SnapshotItem[];
};

export type ContactSection = BaseSection & {
  type: "contact";
  primaryCta?: CTA;
  secondaryCta?: CTA;
  fields?: ContactField[];
};

export type GallerySection = BaseSection & {
  type: "gallery";
  images: GalleryImage[];
};

export type Section =
  | ServicesSection
  | PillarsSection
  | FAQSection
  | ReviewsSection
  | HoursSection
  | SnapshotSection
  | ContactSection
  | GallerySection;

export type LandingPageSchema = {
  meta: {
    title: string;
    description?: string;
  };
  company: {
    name: string;
    category?: string;
    address?: string;
    phone?: string;
    rating?: number;
    reviewCount?: number;
  };
  theme: LandingPageThemeInput;
  navigation?: {
    items: NavigationItem[];
  };
  hero: {
    headline: string;
    subheadline?: string;
    primaryCta?: CTA;
    secondaryCta?: CTA;
    variant?: "split" | "centered";
  };
  sections: Section[];
  footer?: {
    contact?: {
      address?: string;
      phone?: string;
    };
  };
  missingData?: string[];
};

export type LandingLayoutTokens = {
  density: "airy" | "balanced" | "compact";
  radius: "soft" | "rounded" | "sharp";
  containerWidth: string;
  hierarchy: "calm" | "assertive" | "dramatic";
};

export type LandingSpacingTokens = {
  sectionY: string;
  sectionGap: string;
  heroGap: string;
  shellPadding: string;
  cardPadding: string;
};

export type LandingMotionTokens = {
  enabled: boolean;
  hoverLift: number;
  revealDistance: number;
  revealDuration: number;
  revealStagger: number;
  parallax: number;
  timingCurve: [number, number, number, number];
};

export type LandingEffectTokens = {
  surface: "solid" | "soft" | "glassmorphism";
  backdropBlur: number;
  glow: "none" | "soft" | "medium" | "high";
  grid: boolean;
};

export type LandingThemePreset = {
  id: LandingThemePresetName;
  label: string;
  colors: ColorTokens;
  typography: TypographyTokens;
  layout: LandingLayoutTokens;
  spacing: LandingSpacingTokens;
  motion: LandingMotionTokens;
  effects: LandingEffectTokens;
  sectionVariants: Partial<Record<Section["type"], string>>;
};

export type ResolvedLandingTheme = LandingThemePreset & {
  designPrinciple: DesignPrinciple;
  motionPrinciple: MotionPrinciple;
};

export type ExtractedFacts = {
  website: string;
  companyName: string;
  category: string;
  location?: string;
  phone?: string;
  summary: string;
  differentiators: string[];
  services: string[];
  reviews: ReviewItem[];
  faq: FAQItem[];
  hours: HoursItem[];
  gallery: GalleryImage[];
  rating?: number;
  reviewCount?: number;
  missingData: string[];
};

export type CreativeBrief = {
  brandAngle: string;
  audience: string;
  promise: string;
  voice: string;
  visualDirection: string;
  sectionPlan: Array<Section["type"]>;
};
