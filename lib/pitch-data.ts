export const pitchTemplates = [
  {
    id: "corporate-classic",
    name: "Corporate Classic",
    description: "Traditional, polished, and built to earn trust fast.",
    audience: "Law firms, accountants, B2B teams",
  },
  {
    id: "modern-professional",
    name: "Modern Professional",
    description: "Gradient-led and tech-forward without feeling cold.",
    audience: "SaaS, studios, startup teams",
  },
  {
    id: "bold-starter",
    name: "Bold Starter",
    description: "Big energy, sharp contrast, and creative-first pacing.",
    audience: "Agencies, freelancers, designers",
  },
  {
    id: "elegant-minimal",
    name: "Elegant Minimal",
    description: "Quiet luxury, soft rhythm, and editorial spacing.",
    audience: "Architecture, fashion, hospitality",
  },
  {
    id: "warm-friendly",
    name: "Warm Friendly",
    description: "Approachable, upbeat, and local-business ready.",
    audience: "Salons, cafes, service businesses",
  },
] as const;

export const landingFeatures = [
  "Scan any prospect site in minutes",
  "AI restructures copy into a pitch-ready narrative",
  "Brand colors extracted automatically",
  "5 premium proposal templates",
  "Public share links for prospects",
  "Client feedback collection",
  "Visit analytics by device and city",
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
