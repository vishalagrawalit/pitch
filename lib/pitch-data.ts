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

export type PitchPaletteId = string;

export type PitchFontId = string;

export type DesignPhilosophyId = string;

export type MotionPrincipleId = string;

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
    colors: ["#2f3437", "#465f75", "#f27635", "#f39d74", "#eef3f6"],
  },
  {
    id: "ocean-ink",
    name: "Ocean Ink",
    description: "clean, calm, and tech-forward.",
    colors: ["#10182f", "#22407c", "#3347ec", "#6ea6e5", "#d5e7f8"],
  },
  {
    id: "forest-luxe",
    name: "Forest Luxe",
    description: "grounded, premium, and trustworthy.",
    colors: ["#2e6236", "#387857", "#bb3929", "#efe159", "#f5f2ea"],
  },
  {
    id: "berry-pop",
    name: "Berry Pop",
    description: "playful, punchy, and creative.",
    colors: ["#8a1f51", "#d664a6", "#c29bea", "#e5a2d8", "#f2e6f4"],
  },
  {
    id: "sandstone",
    name: "Sandstone",
    description: "soft, editorial, and understated.",
    colors: ["#6e5820", "#c7682e", "#ab8730", "#cb8eab", "#ece3d7"],
  },
  {
    id: "midnight-signal",
    name: "Midnight Signal",
    description: "dark contrast with electric accent hits.",
    colors: ["#000000", "#343434", "#3449e8", "#8e8e8e", "#f8f8f8"],
  },
  {
    id: "ruby-alert",
    name: "Ruby Alert",
    description: "assertive reds with a clean finish.",
    colors: ["#10151f", "#7f1812", "#b53b31", "#ffe26a", "#fff6dc"],
  },
  {
    id: "mint-glass",
    name: "Mint Glass",
    description: "fresh and airy with soft glow energy.",
    colors: ["#0d7b34", "#ff5536", "#8ccd5e", "#eeb5af", "#ccff99"],
  },
  {
    id: "peach-circuit",
    name: "Peach Circuit",
    description: "soft peach with teal and dark framing.",
    colors: ["#383735", "#6cc2cb", "#e86b37", "#ffaaa1", "#f5e8d2"],
  },
  {
    id: "violet-paper",
    name: "Violet Paper",
    description: "gentle editorial purples with bright lift.",
    colors: ["#653b7a", "#c4afd5", "#ffef66", "#f2f5ff", "#f9faff"],
  },
  {
    id: "city-steel",
    name: "City Steel",
    description: "urban neutrals with a strong yellow finish.",
    colors: ["#404265", "#9ab2cd", "#ffd33a", "#eceef4", "#fafbff"],
  },
  {
    id: "sorbet-wave",
    name: "Sorbet Wave",
    description: "summer-bright tones with soft contrast.",
    colors: ["#28b5b5", "#f2b0b8", "#6fd9d2", "#ffe694", "#fff7d3"],
  },
  {
    id: "coal-pop",
    name: "Coal Pop",
    description: "graphic and loud with gallery-style contrast.",
    colors: ["#000000", "#2438eb", "#ff4d00", "#ffd100", "#ffffff"],
  },
  {
    id: "amber-velvet",
    name: "Amber Velvet",
    description: "cinematic warmth with luxe highlights.",
    colors: ["#412f29", "#a77c12", "#ffc62d", "#e8d1cf", "#ffe18a"],
  },
  {
    id: "lagoon-fade",
    name: "Lagoon Fade",
    description: "calm resort blues and minty balance.",
    colors: ["#157f4c", "#ff9f1c", "#59c1e8", "#7ed7cb", "#f3f3ef"],
  },
  {
    id: "ember-surface",
    name: "Ember Surface",
    description: "dark body with hot orange and soft air.",
    colors: ["#31393f", "#3f6078", "#ff6a33", "#f4a17f", "#edf4f8"],
  },
  {
    id: "gallery-warmth",
    name: "Gallery Warmth",
    description: "quiet luxury in warm brown neutrals.",
    colors: ["#6f4d36", "#a55f31", "#ca8558", "#cd9d28", "#dfd7cb"],
  },
  {
    id: "stone-light",
    name: "Stone Light",
    description: "muted gallery palette with clean white space.",
    colors: ["#000000", "#474340", "#9f7c6c", "#cba18f", "#ffffff"],
  },
  {
    id: "copper-line",
    name: "Copper Line",
    description: "metallic warmth with polished softness.",
    colors: ["#715630", "#ad7e2b", "#c57662", "#d58d57", "#e6cfbf"],
  },
  {
    id: "slate-cream",
    name: "Slate Cream",
    description: "classic cool neutrals for clean service brands.",
    colors: ["#3b3b3b", "#666666", "#9a8b61", "#c3cad2", "#f7f9fb"],
  },
  {
    id: "studio-bright",
    name: "Studio Bright",
    description: "creative contrast with pastel confidence.",
    colors: ["#2d1f2f", "#ff5b2e", "#77aeb7", "#efbf9e", "#ffd879"],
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
  {
    id: "space-grotesk-display",
    name: "Space Grotesk Display",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "tech-forward with a stronger display feel.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "space-grotesk-grid",
    name: "Space Grotesk Grid",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "structured and bold for product storytelling.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "space-grotesk-editor",
    name: "Space Grotesk Editor",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "clean and crisp with a magazine-tech edge.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "space-grotesk-wide",
    name: "Space Grotesk Wide",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "spacious and modern for bold hero layouts.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "manrope-soft",
    name: "Manrope Soft",
    className: "font-[family-name:var(--font-manrope)]",
    description: "friendly and conversational for warm brands.",
    mapsToTemplate: "warm-local",
  },
  {
    id: "manrope-studio",
    name: "Manrope Studio",
    className: "font-[family-name:var(--font-manrope)]",
    description: "balanced and modern without feeling cold.",
    mapsToTemplate: "warm-local",
  },
  {
    id: "manrope-clean",
    name: "Manrope Clean",
    className: "font-[family-name:var(--font-manrope)]",
    description: "high-clarity and versatile for service pages.",
    mapsToTemplate: "warm-local",
  },
  {
    id: "manrope-premium",
    name: "Manrope Premium",
    className: "font-[family-name:var(--font-manrope)]",
    description: "minimal and poised for polished layouts.",
    mapsToTemplate: "executive-clean",
  },
  {
    id: "bricolage-poster",
    name: "Bricolage Poster",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "big personality for standout creative pitches.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "bricolage-splash",
    name: "Bricolage Splash",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "playful and energetic for bold brands.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "bricolage-studio",
    name: "Bricolage Studio",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "quirky with sharp rhythm and creative edge.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "bricolage-wave",
    name: "Bricolage Wave",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "expressive and memorable for agency work.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "instrument-serif-classic",
    name: "Instrument Serif Classic",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "refined and elegant for premium presentation.",
    mapsToTemplate: "editorial-luxury",
  },
  {
    id: "instrument-serif-modern",
    name: "Instrument Serif Modern",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "editorial with a cleaner contemporary feel.",
    mapsToTemplate: "editorial-luxury",
  },
  {
    id: "instrument-serif-luxe",
    name: "Instrument Serif Luxe",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "quiet luxury for high-trust pages.",
    mapsToTemplate: "editorial-luxury",
  },
  {
    id: "instrument-serif-press",
    name: "Instrument Serif Press",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "magazine-inspired and story-rich.",
    mapsToTemplate: "editorial-luxury",
  },
  {
    id: "manrope-note",
    name: "Manrope Note",
    className: "font-[family-name:var(--font-manrope)]",
    description: "straightforward and human for helpful copy.",
    mapsToTemplate: "warm-local",
  },
  {
    id: "space-grotesk-pulse",
    name: "Space Grotesk Pulse",
    className: "font-[family-name:var(--font-space-grotesk)]",
    description: "snappy and current for modern product energy.",
    mapsToTemplate: "modern-tech",
  },
  {
    id: "bricolage-club",
    name: "Bricolage Club",
    className: "font-[family-name:var(--font-bricolage)]",
    description: "loud and stylish for creative-first brands.",
    mapsToTemplate: "bold-creative",
  },
  {
    id: "instrument-serif-gallery",
    name: "Instrument Serif Gallery",
    className: "font-[family-name:var(--font-instrument-serif)]",
    description: "gallery-level polish with editorial restraint.",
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
  {
    id: "quiet-tech",
    name: "Quiet Tech",
    description: "high-function visuals with restrained polish and calm spacing.",
  },
  {
    id: "friendly-conversion",
    name: "Friendly Conversion",
    description: "clear copy, warm tone, and direct pathways to action.",
  },
  {
    id: "founder-led",
    name: "Founder Led",
    description: "personal, credible, and human-first presentation.",
  },
  {
    id: "signal-heavy",
    name: "Signal Heavy",
    description: "big visual cues, fast hierarchy, and strong emphasis.",
  },
  {
    id: "soft-premium",
    name: "Soft Premium",
    description: "elevated without stiffness, using warmth and breathing room.",
  },
  {
    id: "campaign-bold",
    name: "Campaign Bold",
    description: "launch-style storytelling with high contrast and motion cues.",
  },
  {
    id: "utility-first",
    name: "Utility First",
    description: "practical, dense with value, and very easy to scan.",
  },
  {
    id: "hospitality-warmth",
    name: "Hospitality Warmth",
    description: "welcoming, polished, and built around comfort and trust.",
  },
  {
    id: "studio-editorial",
    name: "Studio Editorial",
    description: "narrative, art-directed, and composition-conscious.",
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
  {
    id: "editorial-drift",
    name: "Editorial Drift",
    description: "slow reveals with careful stagger and soft directional flow.",
  },
  {
    id: "product-snap",
    name: "Product Snap",
    description: "quick, decisive motion with sharp enter and settle timing.",
  },
  {
    id: "velvet-fade",
    name: "Velvet Fade",
    description: "smooth fade-lifts that keep luxury pages feeling calm.",
  },
  {
    id: "parallax-glide",
    name: "Parallax Glide",
    description: "layered depth movement with restrained travel distance.",
  },
  {
    id: "card-deck",
    name: "Card Deck",
    description: "stacked card choreography for interactive list browsing.",
  },
  {
    id: "ribbon-flow",
    name: "Ribbon Flow",
    description: "horizontal sweeps that feel guided and campaign-like.",
  },
  {
    id: "soft-zoom",
    name: "Soft Zoom",
    description: "gentle scale-ins that keep layouts feeling alive but calm.",
  },
  {
    id: "kinetic-copy",
    name: "Kinetic Copy",
    description: "headline-led motion with tight sequencing around text.",
  },
  {
    id: "depth-pop",
    name: "Depth Pop",
    description: "foreground emphasis with faster accent motion for highlights.",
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
