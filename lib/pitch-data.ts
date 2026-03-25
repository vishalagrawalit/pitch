export type PitchTemplateId =
  | "executive-clean"
  | "modern-tech"
  | "bold-creative"
  | "warm-local"
  | "editorial-luxury";

export type PitchTemplate = {
  id: PitchTemplateId;
  name: string;
  description: string;
  audience: string;
  mood: string;
  headingFont: string;
  bodyFont: string;
  headingFontLabel: string;
  bodyFontLabel: string;
  previewGradient: string;
  surfaceClassName: string;
  accentClassName: string;
  ctaStyle: "solid" | "outlined" | "glass" | "soft";
  layout: "stacked" | "split" | "editorial" | "immersive" | "storyboard";
};

export type PitchPaletteId =
  | "sunset-glow"
  | "ocean-ink"
  | "forest-luxe"
  | "berry-pop"
  | "sandstone";

export type PitchFontId =
  | "space-grotesk"
  | "manrope"
  | "bricolage"
  | "instrument-serif";

export type DesignPhilosophyId =
  | "premium-minimal"
  | "bold-future"
  | "warm-human"
  | "editorial-luxury";

export type CursorDesignId =
  | "soft-glow"
  | "magnetic-ring"
  | "minimal-dot"
  | "no-custom-cursor";

export type MotionPrincipleId =
  | "calm-float"
  | "crisp-spring"
  | "cinematic-depth"
  | "minimal-motion";

export const pitchTemplates: PitchTemplate[] = [
  {
    id: "executive-clean",
    name: "Executive Clean",
    description: "calm, premium, and high-trust for serious businesses.",
    audience: "law firms, consultants, finance, b2b teams",
    mood: "polished, trustworthy, measured",
    headingFont: "font-[family-name:var(--font-instrument-serif)]",
    bodyFont: "font-[family-name:var(--font-manrope)]",
    headingFontLabel: "Instrument Serif",
    bodyFontLabel: "Manrope",
    previewGradient:
      "bg-[linear-gradient(145deg,_#0f172a_0%,_#1e293b_52%,_#c084fc_100%)]",
    surfaceClassName: "bg-white/82 backdrop-blur-xl border-white/60",
    accentClassName: "bg-slate-950 text-white",
    ctaStyle: "solid",
    layout: "split",
  },
  {
    id: "modern-tech",
    name: "Modern Tech",
    description: "sharp contrast and forward motion for product-led brands.",
    audience: "saas, startups, software studios",
    mood: "confident, precise, product-forward",
    headingFont: "font-[family-name:var(--font-space-grotesk)]",
    bodyFont: "font-[family-name:var(--font-manrope)]",
    headingFontLabel: "Space Grotesk",
    bodyFontLabel: "Manrope",
    previewGradient:
      "bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.4),_transparent_35%),linear-gradient(160deg,_#020617_0%,_#0f172a_48%,_#1d4ed8_100%)]",
    surfaceClassName: "bg-slate-950/88 backdrop-blur-xl border-slate-700/70 text-white",
    accentClassName: "bg-cyan-400 text-slate-950",
    ctaStyle: "glass",
    layout: "immersive",
  },
  {
    id: "bold-creative",
    name: "Bold Creative",
    description: "big personality and standout rhythm for brands that want energy.",
    audience: "agencies, creators, studios, challenger brands",
    mood: "playful, expressive, punchy",
    headingFont: "font-[family-name:var(--font-bricolage)]",
    bodyFont: "font-[family-name:var(--font-manrope)]",
    headingFontLabel: "Bricolage Grotesque",
    bodyFontLabel: "Manrope",
    previewGradient:
      "bg-[linear-gradient(140deg,_#240046_0%,_#7b2cbf_44%,_#ff7b00_100%)]",
    surfaceClassName: "bg-white/85 backdrop-blur-xl border-white/60",
    accentClassName: "bg-fuchsia-600 text-white",
    ctaStyle: "soft",
    layout: "storyboard",
  },
  {
    id: "warm-local",
    name: "Warm Local",
    description: "friendly and inviting for service businesses that win on connection.",
    audience: "salons, cafes, clinics, neighborhood businesses",
    mood: "approachable, upbeat, human",
    headingFont: "font-[family-name:var(--font-manrope)]",
    bodyFont: "font-[family-name:var(--font-manrope)]",
    headingFontLabel: "Manrope",
    bodyFontLabel: "Manrope",
    previewGradient:
      "bg-[radial-gradient(circle_at_top_left,_rgba(254,215,170,0.55),_transparent_30%),linear-gradient(150deg,_#7c2d12_0%,_#ea580c_52%,_#facc15_100%)]",
    surfaceClassName: "bg-white/82 backdrop-blur-xl border-orange-100/80",
    accentClassName: "bg-orange-500 text-white",
    ctaStyle: "solid",
    layout: "stacked",
  },
  {
    id: "editorial-luxury",
    name: "Editorial Luxury",
    description: "quiet drama and elegant spacing for high-end presentation.",
    audience: "hospitality, architecture, fashion, premium services",
    mood: "elevated, minimal, refined",
    headingFont: "font-[family-name:var(--font-instrument-serif)]",
    bodyFont: "font-[family-name:var(--font-space-grotesk)]",
    headingFontLabel: "Instrument Serif",
    bodyFontLabel: "Space Grotesk",
    previewGradient:
      "bg-[linear-gradient(145deg,_#111827_0%,_#374151_45%,_#d4af37_100%)]",
    surfaceClassName: "bg-stone-50/90 backdrop-blur-xl border-stone-200/80",
    accentClassName: "bg-stone-900 text-stone-50",
    ctaStyle: "outlined",
    layout: "editorial",
  },
];

export const pitchPalettes: Array<{
  id: PitchPaletteId;
  name: string;
  description: string;
  colors: string[];
}> = [
  {
    id: "sunset-glow",
    name: "Sunset Glow",
    description: "warm, bright, and high-energy.",
    colors: ["#7c3aed", "#f97316", "#1f2937"],
  },
  {
    id: "ocean-ink",
    name: "Ocean Ink",
    description: "clean, calm, and tech-forward.",
    colors: ["#0f172a", "#0ea5e9", "#38bdf8"],
  },
  {
    id: "forest-luxe",
    name: "Forest Luxe",
    description: "grounded, premium, and trustworthy.",
    colors: ["#14532d", "#84cc16", "#f8fafc"],
  },
  {
    id: "berry-pop",
    name: "Berry Pop",
    description: "playful, punchy, and creative.",
    colors: ["#831843", "#ec4899", "#fdf2f8"],
  },
  {
    id: "sandstone",
    name: "Sandstone",
    description: "soft, editorial, and understated.",
    colors: ["#44403c", "#d6d3d1", "#fafaf9"],
  },
];

export const pitchFonts: Array<{
  id: PitchFontId;
  name: string;
  className: string;
  description: string;
  mapsToTemplate: PitchTemplateId;
}> = [
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "sharp and modern for product-style landing pages.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "manrope",
    name: "Manrope",
    className: "font-[family-name:var(--font-manrope)]",
    description: "clean and versatile for approachable service brands.",
    mapsToTemplate: "warm-local",
  },
  {
    id: "bricolage",
    name: "Bricolage Grotesque",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "bold and expressive for creative brands.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "instrument-serif",
    name: "Instrument Serif",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "elevated and editorial for premium presentation.",
    mapsToTemplate: "editorial-luxury",
  },
];

export const designPhilosophies: Array<{
  id: DesignPhilosophyId;
  name: string;
  description: string;
}> = [
  {
    id: "premium-minimal",
    name: "Premium Minimal",
    description: "quiet confidence, precise spacing, and luxury restraint.",
  },
  {
    id: "bold-future",
    name: "Bold Future",
    description: "forward-looking, sharp, and visibly high-tech.",
  },
  {
    id: "warm-human",
    name: "Warm Human",
    description: "friendly, welcoming, and built around trust.",
  },
  {
    id: "editorial-luxury",
    name: "Editorial Luxury",
    description: "magazine-grade composition with polished storytelling.",
  },
];

export const cursorDesigns: Array<{
  id: CursorDesignId;
  name: string;
  description: string;
}> = [
  {
    id: "soft-glow",
    name: "Soft Glow",
    description: "subtle glow and smooth trailing motion.",
  },
  {
    id: "magnetic-ring",
    name: "Magnetic Ring",
    description: "ring cursor that pulls toward interactive elements.",
  },
  {
    id: "minimal-dot",
    name: "Minimal Dot",
    description: "small precise dot with tiny hover expansion.",
  },
  {
    id: "no-custom-cursor",
    name: "Native Cursor",
    description: "keep it clean and skip a custom cursor system.",
  },
];

export const motionPrinciples: Array<{
  id: MotionPrincipleId;
  name: string;
  description: string;
}> = [
  {
    id: "calm-float",
    name: "Calm Float",
    description: "gentle reveals, soft parallax, and relaxed pacing.",
  },
  {
    id: "crisp-spring",
    name: "Crisp Spring",
    description: "snappy entrance motion with energetic spring timing.",
  },
  {
    id: "cinematic-depth",
    name: "Cinematic Depth",
    description: "layered parallax and dramatic reveal choreography.",
  },
  {
    id: "minimal-motion",
    name: "Minimal Motion",
    description: "very restrained movement with accessibility-first pacing.",
  },
];

export function getPitchTemplate(templateId: string | null | undefined) {
  return (
    pitchTemplates.find((template) => template.id === templateId) ??
    pitchTemplates.find((template) => template.id === "modern-tech") ??
    pitchTemplates[0]
  );
}

export function getPitchPalette(paletteId: string | null | undefined) {
  return (
    pitchPalettes.find((palette) => palette.id === paletteId) ??
    pitchPalettes.find((palette) => palette.id === "sunset-glow") ??
    pitchPalettes[0]
  );
}

export function getPitchFont(fontId: string | null | undefined) {
  return (
    pitchFonts.find((font) => font.id === fontId) ??
    pitchFonts.find((font) => font.id === "space-grotesk") ??
    pitchFonts[0]
  );
}

export function getDesignPhilosophy(philosophyId: string | null | undefined) {
  return (
    designPhilosophies.find((item) => item.id === philosophyId) ??
    designPhilosophies.find((item) => item.id === "premium-minimal") ??
    designPhilosophies[0]
  );
}

export function getCursorDesign(cursorId: string | null | undefined) {
  return (
    cursorDesigns.find((item) => item.id === cursorId) ??
    cursorDesigns.find((item) => item.id === "soft-glow") ??
    cursorDesigns[0]
  );
}

export function getMotionPrinciple(motionId: string | null | undefined) {
  return (
    motionPrinciples.find((item) => item.id === motionId) ??
    motionPrinciples.find((item) => item.id === "crisp-spring") ??
    motionPrinciples[0]
  );
}

export const landingFeatures = [
  "Scan any prospect site in minutes",
  "AI restructures copy into a pitch-ready narrative",
  "Brand colors extracted automatically",
  "5 landing-page style directions with font pairings",
  "Client-facing share links for every preview",
  "Live edit mode for copy and design direction",
  "Feedback collection built into the preview",
  "Lead sourcing workflow for agencies",
];

export const industryColors = {
  barber: ["#1F2937", "#D4AF37"],
  restaurant: ["#DC2626", "#F97316"],
  "law-firm": ["#1E3A5F", "#64748B"],
  dentist: ["#0D9488", "#3B82F6"],
  salon: ["#7C3AED", "#EC4899"],
  tech: ["#3B82F6", "#06B6D4"],
} as const;
