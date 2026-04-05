"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardBody,
  Chip,
  Progress,
} from "@heroui/react";
import { toast } from "sonner";

import { useCredits } from "@/components/credits-provider";
import { PitchGenericLoader } from "@/components/generic-loader";
import { SetupWarning } from "@/components/setup-warning";
import { dashboardOverviewQueryKey } from "@/hooks/useDashboardOverview";
import { PitchButton } from "@/components/ui/button";
import { PitchLargeTextAreaField, PitchTextAreaField, PitchTextField } from "@/components/ui/fields";
import { PitchHorizontalScroll } from "@/components/ui/horizontal-scroll";
import {
  getPitchFont,
  getPitchPalette,
  getDesignPhilosophy,
  getMotionPrinciple,
  designPhilosophies,
  motionPrinciples,
  pitchFonts,
  pitchPalettes,
  type DesignPhilosophyId,
  type MotionPrincipleId,
  type PitchFontId,
  type PitchPaletteId,
} from "@/lib/pitch-data";
import { getBrowserSessionUser } from "@/lib/auth/client";
import {
  CREATIVE_BRIEF_CREDIT_COST,
  LANDING_PAGE_CREDIT_COST,
  formatCredits,
} from "@/lib/credits";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth } from "@/lib/supabase/invoke";
import { slugify } from "@/lib/utils";

const pitchSteps = [
  { number: 1, label: "source" },
  { number: 2, label: "style" },
  { number: 3, label: "review" },
] as const;

function readMapsDraft(contextKey: string | null) {
  if (!contextKey || typeof window === "undefined") {
    return { sourceText: "", googleMapsUrl: null as string | null };
  }

  const raw = window.sessionStorage.getItem(contextKey);
  if (!raw) {
    return { sourceText: "", googleMapsUrl: null as string | null };
  }

  try {
    const parsed = JSON.parse(raw) as { sourceText?: string; googleMapsUrl?: string | null };
    return {
      sourceText: parsed.sourceText ?? "",
      googleMapsUrl: parsed.googleMapsUrl ?? null,
    };
  } catch {
    return { sourceText: "", googleMapsUrl: null as string | null };
  }
}

function normalizeWebsiteUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function getCompanyFromWebsite(value: string) {
  try {
    const hostname = new URL(value).hostname.replace(/^www\./, "");
    const label = hostname.split(".")[0] ?? "";
    return label
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  } catch {
    return "";
  }
}

type LeadSourceRow = {
  preview_id?: string | null;
  status?: "new" | "draft" | "pitched" | "converted";
};

type ProcessContentPayload = {
  scrapedContent?: Record<string, unknown>;
  brandColors?: string[];
  customInput?: string;
  creativeBrief?: string;
  mode?: "brief_only" | "landing_page_only" | "full";
  designPreferences?: {
    paletteName?: string;
    fontFamilyName?: string;
    designPhilosophyName?: string;
    cursorDesignName?: string;
    motionPrincipleName?: string;
    userNotes?: string;
  };
};

type ProcessContentResult = {
  code?: string;
  creativeBriefRequest?: string;
  creativeBrief?: string;
};

type SavedStyleSelection = {
  paletteId: PitchPaletteId;
  paletteName: string;
  fontId: PitchFontId;
  fontName: string;
  philosophyId: DesignPhilosophyId;
  philosophyName: string;
  motionId: MotionPrincipleId;
  motionName: string;
  notes: string;
};

type BuildPackage = "hosted_rebuild" | "full_creative";

const FULL_CREATIVE_BRIEF_ADDON_CREDIT_COST = 20;

const buildPackageOptions: Array<{
  id: BuildPackage;
  label: string;
  eyebrow: string;
  description: string;
  briefCost: number;
  totalCost: number;
}> = [
  {
    id: "hosted_rebuild",
    label: "hosted rebuild",
    eyebrow: "lower cost",
    description: "generate the style brief, build the landing page, and host it here.",
    briefCost: CREATIVE_BRIEF_CREDIT_COST,
    totalCost: CREATIVE_BRIEF_CREDIT_COST + LANDING_PAGE_CREDIT_COST,
  },
  {
    id: "full_creative",
    label: "full creative package",
    eyebrow: "higher cost",
    description: "generate the complete creative brief first, then move into landing page generation.",
    briefCost: CREATIVE_BRIEF_CREDIT_COST + FULL_CREATIVE_BRIEF_ADDON_CREDIT_COST,
    totalCost:
      CREATIVE_BRIEF_CREDIT_COST + FULL_CREATIVE_BRIEF_ADDON_CREDIT_COST + LANDING_PAGE_CREDIT_COST,
  },
];

const cleanTextareaClasses = {
  label: "mb-2 text-sm text-[rgba(10,15,26,0.52)]",
  description: "mt-2 text-xs text-[rgba(10,15,26,0.48)]",
  inputWrapper:
    "border border-slate-200 bg-white/88 px-3 py-3 shadow-none data-[hover=true]:border-slate-300",
  input: "whitespace-pre-wrap break-all leading-7 text-[rgba(10,15,26,0.86)]",
};

const pitchStyleCombos = [
  {
    id: "sunset-space",
    paletteId: "sunset-glow" as PitchPaletteId,
    fontId: "space-grotesk" as PitchFontId,
    label: "Sunset Signal",
    caption: "sharp and high-energy for punchy product-style pitches.",
  },
  {
    id: "sunset-manrope",
    paletteId: "sunset-glow" as PitchPaletteId,
    fontId: "manrope" as PitchFontId,
    label: "Warm Launch",
    caption: "friendly, bright, and easy to trust.",
  },
  {
    id: "ocean-space",
    paletteId: "ocean-ink" as PitchPaletteId,
    fontId: "space-grotesk" as PitchFontId,
    label: "Blue Current",
    caption: "clean tech energy with confident contrast.",
  },
  {
    id: "ocean-instrument",
    paletteId: "ocean-ink" as PitchPaletteId,
    fontId: "instrument-serif" as PitchFontId,
    label: "Editorial Signal",
    caption: "modern calm with a premium headline feel.",
  },
  {
    id: "forest-manrope",
    paletteId: "forest-luxe" as PitchPaletteId,
    fontId: "manrope" as PitchFontId,
    label: "Trust Builder",
    caption: "grounded and clear for service businesses.",
  },
  {
    id: "forest-instrument",
    paletteId: "forest-luxe" as PitchPaletteId,
    fontId: "instrument-serif" as PitchFontId,
    label: "Estate Green",
    caption: "quiet luxury with a strong premium read.",
  },
  {
    id: "berry-bricolage",
    paletteId: "berry-pop" as PitchPaletteId,
    fontId: "bricolage" as PitchFontId,
    label: "Studio Pop",
    caption: "expressive and playful for standout creative work.",
  },
  {
    id: "berry-space",
    paletteId: "berry-pop" as PitchPaletteId,
    fontId: "space-grotesk" as PitchFontId,
    label: "Neon Bloom",
    caption: "bold color with a crisp modern edge.",
  },
  {
    id: "sandstone-instrument",
    paletteId: "sandstone" as PitchPaletteId,
    fontId: "instrument-serif" as PitchFontId,
    label: "Soft Editorial",
    caption: "muted, elegant, and presentation-first.",
  },
  {
    id: "sandstone-manrope",
    paletteId: "sandstone" as PitchPaletteId,
    fontId: "manrope" as PitchFontId,
    label: "Quiet Modern",
    caption: "minimal and polished without feeling cold.",
  },
];

const randomCursorDesigns = [
  {
    name: "Soft Glow",
    description: "subtle glow and smooth trailing motion.",
  },
  {
    name: "Magnetic Ring",
    description: "ring cursor that pulls toward interactive elements.",
  },
  {
    name: "Minimal Dot",
    description: "small precise dot with tiny hover expansion.",
  },
  {
    name: "Glass Orbit",
    description: "soft ring with a frosted hover state around targets.",
  },
  {
    name: "Trailing Comet",
    description: "small head with a light trail that follows movement.",
  },
  {
    name: "Snap Outline",
    description: "quick outline that locks onto interactive blocks.",
  },
  {
    name: "Soft Square",
    description: "rounded-square cursor for graphic layouts and cards.",
  },
  {
    name: "Halo Pulse",
    description: "subtle pulsing glow for high-end motion systems.",
  },
  {
    name: "Magnetic Fill",
    description: "cursor gently fills buttons and chips on hover.",
  },
  {
    name: "Editorial Underline",
    description: "underline-led hover accent for text-heavy pages.",
  },
  {
    name: "Pixel Blink",
    description: "tiny digital cursor with blinking hover feedback.",
  },
  {
    name: "Ripple Dot",
    description: "minimal dot with expanding ripples on interaction.",
  },
] as const;

const philosophyPreviewStyles: Record<string, { frame: string; orb: string; accent: string }> = {
  "premium-minimal": {
    frame:
      "bg-[linear-gradient(135deg,#f8fbff_0%,#e9eef7_55%,#ffffff_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(77,166,255,0.32)_0%,rgba(77,166,255,0.02)_68%,transparent_72%)]",
    accent: "bg-[#dbe8f7]",
  },
  "bold-future": {
    frame: "bg-[linear-gradient(135deg,#07111f_0%,#153a74_45%,#4da6ff_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.26)_0%,rgba(255,255,255,0.04)_58%,transparent_70%)]",
    accent: "bg-[#8cc7ff]",
  },
  "warm-human": {
    frame: "bg-[linear-gradient(135deg,#fff6ea_0%,#ffd8b8_45%,#f5b17a_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.55)_0%,rgba(255,255,255,0.04)_60%,transparent_72%)]",
    accent: "bg-[#f7c79a]",
  },
  "editorial-luxury": {
    frame: "bg-[linear-gradient(135deg,#f7f3ec_0%,#d7c2a4_48%,#86725c_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,248,234,0.6)_0%,rgba(255,248,234,0.08)_58%,transparent_72%)]",
    accent: "bg-[#dbc8ad]",
  },
};

const motionPreviewStyles: Record<string, { frame: string; orb: string; accent: string }> = {
  "calm-float": {
    frame: "bg-[linear-gradient(135deg,#eef8ff_0%,#c8ecff_46%,#d8e8ff_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.85)_0%,rgba(255,255,255,0.08)_60%,transparent_72%)]",
    accent: "bg-[#d7ebff]",
  },
  "crisp-spring": {
    frame: "bg-[linear-gradient(135deg,#f4f9ff_0%,#c4ddff_38%,#7fb2ff_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(255,255,255,0.08)_52%,transparent_70%)]",
    accent: "bg-[#bddbff]",
  },
  "cinematic-depth": {
    frame: "bg-[linear-gradient(135deg,#0b1327_0%,#27446f_48%,#8fc2ff_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.02)_56%,transparent_70%)]",
    accent: "bg-[#8dbfff]",
  },
  "minimal-motion": {
    frame: "bg-[linear-gradient(135deg,#fafcff_0%,#edf2f7_46%,#dce6ef_100%)]",
    orb: "bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(255,255,255,0.08)_55%,transparent_70%)]",
    accent: "bg-[#dde7f0]",
  },
};

function getPreviewVisual(
  id: string,
  fallback: { frame: string; orb: string; accent: string },
  styles: Record<string, { frame: string; orb: string; accent: string }>,
) {
  return styles[id] ?? fallback;
}

async function invokeProcessContent(
  client: ReturnType<typeof createSupabaseBrowserClient>,
  functionName: string,
  payload: ProcessContentPayload,
) {
  const { data, error } = await invokeWithAuth<ProcessContentResult>(client, functionName, payload);

  if (error) {
    throw new Error(error.message);
  }

  return data ?? null;
}

function NewPitchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const { availableCredits, canAfford, openPaywall, spendCredits, refundCredits } = useCredits();
  const autoStartHandledRef = useRef(false);
  const draftPreviewLoadedRef = useRef<string | null>(null);
  const scrapeRequestLockRef = useRef(false);
  const [step, setStep] = useState(1);
  const leadId = searchParams.get("leadId");
  const previewId = searchParams.get("previewId");
  const source = searchParams.get("source");
  const contextKey = searchParams.get("contextKey");
  const autoStart = searchParams.get("autostart");
  const mapsDraft = useMemo(() => readMapsDraft(contextKey), [contextKey]);
  const [company, setCompany] = useState(searchParams.get("company") ?? "");
  const [website, setWebsite] = useState(normalizeWebsiteUrl(searchParams.get("website") ?? ""));
  const [mapsSourceText, setMapsSourceText] = useState(mapsDraft.sourceText);
  const [mapsSourceUrl, setMapsSourceUrl] = useState<string | null>(mapsDraft.googleMapsUrl);
  const [scrapedContent, setScrapedContent] = useState<Record<string, unknown> | null>(null);
  const [processedSchema, setProcessedSchema] = useState<Record<string, unknown> | null>(null);
  const [generatedLandingPageData, setGeneratedLandingPageData] = useState<Record<string, unknown> | null>(null);
  const [creativeBrief, setCreativeBrief] = useState("");
  const [draftPreviewId, setDraftPreviewId] = useState<string | null>(previewId);
  const [generatedLandingPageCode, setGeneratedLandingPageCode] = useState("");
  const [isGeneratingStyleBrief, setIsGeneratingStyleBrief] = useState(false);
  const [selectedPalette, setSelectedPalette] = useState<PitchPaletteId>("sunset-glow");
  const [selectedFont, setSelectedFont] = useState<PitchFontId>("space-grotesk");
  const [selectedPhilosophy, setSelectedPhilosophy] =
    useState<DesignPhilosophyId>("premium-minimal");
  const [selectedMotion, setSelectedMotion] = useState<MotionPrincipleId>("crisp-spring");
  const [selectedBuildPackage, setSelectedBuildPackage] =
    useState<BuildPackage>("hosted_rebuild");
  const [aiNotes, setAiNotes] = useState("");
  const [isFetchingSource, setIsFetchingSource] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isMapsFlow = source === "maps";

  const palette = getPitchPalette(selectedPalette);
  const font = getPitchFont(selectedFont);
  const philosophy = getDesignPhilosophy(selectedPhilosophy);
  const motion = getMotionPrinciple(selectedMotion);
  const visibleDesignPhilosophies = designPhilosophies.slice(0, 5);
  const visibleMotionPrinciples = motionPrinciples.slice(0, 5);
  const selectedCursor = useMemo(
    () => randomCursorDesigns[Math.floor(Math.random() * randomCursorDesigns.length)],
    [],
  );
  const selectedComboId =
    pitchStyleCombos.find(
      (combo) => combo.paletteId === selectedPalette && combo.fontId === selectedFont,
    )?.id ?? null;
  const selectedBuildOption =
    buildPackageOptions.find((option) => option.id === selectedBuildPackage) ??
    buildPackageOptions[0];
  const selectedBriefCost = selectedBuildOption.briefCost;
  const selectedTotalCost = selectedBuildOption.totalCost;

  const selectedStyleSummary: SavedStyleSelection = useMemo(
    () => ({
      paletteId: palette.id,
      paletteName: palette.name,
      fontId: font.id,
      fontName: font.name,
      philosophyId: philosophy.id,
      philosophyName: philosophy.name,
      motionId: motion.id,
      motionName: motion.name,
      notes: aiNotes,
    }),
    [aiNotes, font.id, font.name, motion.id, motion.name, palette.id, palette.name, philosophy.id, philosophy.name],
  );

  useEffect(() => {
    if (company.trim() || !website.trim()) return;
    const derivedCompany = getCompanyFromWebsite(website);
    if (derivedCompany) {
      setCompany(derivedCompany);
    }
  }, [company, website]);

  useEffect(() => {
    if (!previewId || draftPreviewLoadedRef.current === previewId) return;

    const client = supabase;
    if (!client) return;

    draftPreviewLoadedRef.current = previewId;

    void (async () => {
      const user = await getBrowserSessionUser(client);

      if (!user) return;

      const { data, error } = await client
        .from("client_previews")
        .select(
          "id, client_name, original_url, scraped_content, generated_landing_page_data, generated_landing_page_code, processed_schema, style_brief, selected_style, brand_colors, template_id",
        )
        .eq("id", previewId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) {
        return;
      }

      const savedStyle = (data.selected_style ?? null) as SavedStyleSelection | null;

      setDraftPreviewId(data.id);
      setCompany(data.client_name ?? "");
      setWebsite(data.original_url ?? "");
      setScrapedContent((data.scraped_content as Record<string, unknown> | null) ?? null);
      setCreativeBrief(data.style_brief ?? "");
      setGeneratedLandingPageCode(data.generated_landing_page_code ?? "");
      setGeneratedLandingPageData((data.generated_landing_page_data as Record<string, unknown> | null) ?? null);
      setProcessedSchema((data.processed_schema as Record<string, unknown> | null) ?? null);

      if (savedStyle) {
        setSelectedPalette(savedStyle.paletteId);
        setSelectedFont(savedStyle.fontId);
        setSelectedPhilosophy(savedStyle.philosophyId);
        setSelectedMotion(savedStyle.motionId);
        setAiNotes(savedStyle.notes ?? "");
      }

      if (data.style_brief) {
        setStep(3);
      }
    })();
  }, [previewId, supabase]);

  const goToScrapeReview = useCallback(() => {
    if (scrapeRequestLockRef.current || isFetchingSource || isPending) {
      return;
    }

    const client = supabase;
    if (!client) {
      toast.error("add Supabase env values first.");
      return;
    }

    if (!company.trim()) {
      toast.error("add the company name first.");
      return;
    }

    if (!isMapsFlow && !website.trim()) {
      toast.error("add the website url first.");
      return;
    }

    if (isMapsFlow && !mapsSourceText.trim()) {
      toast.error("we need the google maps details before we can continue.");
      return;
    }

    scrapeRequestLockRef.current = true;
    setIsFetchingSource(true);

    startTransition(async () => {
      try {
        if (isMapsFlow) {
          const mapsPayload = {
            source: "google-maps",
            markdown: mapsSourceText,
            metadata: {
              source_url: mapsSourceUrl,
            },
          };
          setScrapedContent(mapsPayload);
          setStep(2);
          return;
        }

        const user = await getBrowserSessionUser(client);

        if (user) {
          if (leadId) {
            const { data: leadSourceData, error: leadSourceError } = await client
              .from("leads")
              .select("preview_id, status")
              .eq("id", leadId)
              .eq("user_id", user.id)
              .maybeSingle();

            const leadSourceRow = leadSourceData as LeadSourceRow | null;

            if (!leadSourceError && leadSourceRow?.preview_id) {
              const { data: linkedPreview, error: linkedPreviewError } = await client
                .from("client_previews")
                .select("scraped_content")
                .eq("id", leadSourceRow.preview_id)
                .eq("user_id", user.id)
                .maybeSingle();

              const linkedPreviewRow = linkedPreview as { scraped_content?: unknown } | null;

              if (!linkedPreviewError && linkedPreviewRow?.scraped_content) {
                setScrapedContent(linkedPreviewRow.scraped_content as Record<string, unknown>);
                setDraftPreviewId(leadSourceRow.preview_id);
                setStep(2);
                toast.success("we found saved source data on this preview, so we reused it.");
                return;
              }
            }
          }

          const { data: existingPreview, error: existingPreviewError } = await client
            .from("client_previews")
            .select("scraped_content")
            .eq("user_id", user.id)
            .eq("original_url", website)
            .not("scraped_content", "is", null)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          const existingPreviewRow = existingPreview as { scraped_content?: unknown } | null;

          if (!existingPreviewError && existingPreviewRow?.scraped_content) {
            setScrapedContent(existingPreviewRow.scraped_content as Record<string, unknown>);
            setStep(2);
            toast.success("we found an existing scrape in your database, so we reused it.");
            return;
          }
        }

        const scrapeResult = await invokeWithAuth(client, "firecrawl-scrape", {
          url: website,
          options: { formats: ["markdown", "html"] },
        });

        if (scrapeResult.error) {
          toast.error(scrapeResult.error.message);
          return;
        }

        const scrapePayload = (scrapeResult.data as Record<string, unknown> | null) ?? null;
        setScrapedContent(scrapePayload);
        setStep(2);
        toast.success("site data scraped. styling is ready for you now.");
      } finally {
        setIsFetchingSource(false);
        scrapeRequestLockRef.current = false;
      }
    });
  }, [company, isFetchingSource, isMapsFlow, isPending, leadId, mapsSourceText, mapsSourceUrl, supabase, website]);

  useEffect(() => {
    if (autoStart !== "website" || autoStartHandledRef.current) return;
    if (!website.trim() || !company.trim() || step !== 1 || isPending) return;

    autoStartHandledRef.current = true;
    goToScrapeReview();
  }, [autoStart, company, goToScrapeReview, isPending, step, website]);

  const buildProcessPayload = useCallback((): ProcessContentPayload => {
    const customInput = [
      isMapsFlow ? mapsSourceText : null,
      aiNotes.trim() ? `user notes for the landing page:\n${aiNotes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    return {
      scrapedContent: isMapsFlow ? undefined : scrapedContent ?? undefined,
      customInput: customInput || undefined,
      brandColors: palette.colors,
      mode: selectedBuildPackage === "full_creative" ? "full" : "brief_only",
      designPreferences: {
        paletteName: palette.name,
        fontFamilyName: font.name,
        designPhilosophyName: philosophy.name,
        cursorDesignName: `${selectedCursor.name}: ${selectedCursor.description}`,
        motionPrincipleName: motion.name,
        userNotes: aiNotes,
      },
    };
  }, [
    aiNotes,
    font.name,
    isMapsFlow,
    mapsSourceText,
    palette.colors,
    palette.name,
    philosophy.name,
    scrapedContent,
    selectedCursor.description,
    selectedCursor.name,
    selectedBuildPackage,
    motion.name,
  ]);

  const syncDraftPreviewInUrl = useCallback((nextPreviewId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("previewId", nextPreviewId);
    router.replace(`/dashboard/new?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  const persistStyleDraft = useCallback(async ({
    nextCreativeBrief,
  }: {
    nextCreativeBrief?: string;
  } = {}) => {
    const client = supabase;
    if (!client) {
      throw new Error("add Supabase env values first.");
    }

    const user = await getBrowserSessionUser(client);
    if (!user) {
      throw new Error("sign in first.");
    }

    const prefix =
      user.user_metadata?.full_name?.toLowerCase().split(" ").join("-") ||
      user.email?.split("@")[0] ||
      "creator";
    const baseSlug = `${slugify(prefix)}/${slugify(company)}`;
    const originalUrl = website || mapsSourceUrl || "https://www.google.com/maps";
    const payload = {
      client_name: company,
      original_url: originalUrl,
      template_id: font.mapsToTemplate,
      scraped_content: scrapedContent,
      style_brief: nextCreativeBrief ?? null,
      selected_style: selectedStyleSummary,
      brand_colors: palette.colors,
    };

    if (draftPreviewId) {
      const { error } = await client
        .from("client_previews")
        .update(payload as never)
        .eq("id", draftPreviewId)
        .eq("user_id", user.id);

      if (error) {
        throw new Error(error.message);
      }

      if (leadId) {
        await client
          .from("leads")
          .update({
            preview_id: draftPreviewId,
          } as never)
          .eq("id", leadId)
          .eq("user_id", user.id);
      }

      syncDraftPreviewInUrl(draftPreviewId);
      return draftPreviewId;
    }

    const draftSlug = `${baseSlug}-${Date.now()}`;
    const { data, error } = await client
      .from("client_previews")
      .insert({
        user_id: user.id,
        slug: draftSlug,
        ...payload,
      } as never)
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const insertedPreview = data as { id: string } | null;
    if (!insertedPreview?.id) {
      throw new Error("style draft saved but no preview id came back.");
    }

    if (leadId) {
      await client
        .from("leads")
        .update({
          preview_id: insertedPreview.id,
        } as never)
        .eq("id", leadId)
        .eq("user_id", user.id);
    }

    setDraftPreviewId(insertedPreview.id);
    syncDraftPreviewInUrl(insertedPreview.id);
    return insertedPreview.id;
  }, [company, draftPreviewId, font.mapsToTemplate, leadId, mapsSourceUrl, palette.colors, scrapedContent, selectedStyleSummary, supabase, syncDraftPreviewInUrl, website]);

  function generateStyleBrief() {
    const client = supabase;
    if (!client) {
      toast.error("add Supabase env values first.");
      return;
    }

    if (!canAfford(selectedBriefCost)) {
      openPaywall({
        actionLabel:
          selectedBuildPackage === "full_creative"
            ? "full creative brief generation"
            : "hosted rebuild brief generation",
        requiredCredits: selectedBriefCost,
      });
      return;
    }

    setStep(3);
    setIsGeneratingStyleBrief(true);
    setCreativeBrief("");
    setGeneratedLandingPageData(null);
    setGeneratedLandingPageCode("");
    setProcessedSchema(null);

    void (async () => {
      let charged = false;
      try {
        spendCredits(
          selectedBriefCost,
          selectedBuildPackage === "full_creative"
            ? "full creative brief generation"
            : "hosted rebuild brief generation",
          `creative-brief-${Date.now()}`,
        );
        charged = true;
        await persistStyleDraft();

        const result = await invokeProcessContent(client, "generate-style-brief", {
          ...buildProcessPayload(),
        });

        const nextCreativeBrief = result?.creativeBrief ?? "";

        setCreativeBrief(nextCreativeBrief);
        await persistStyleDraft({
          nextCreativeBrief,
        });

        toast.success("style brief is ready.");
      } catch (error) {
        if (charged) {
          refundCredits(
            selectedBriefCost,
            selectedBuildPackage === "full_creative"
              ? "full creative brief refund"
              : "hosted rebuild brief refund",
            `creative-brief-refund-${Date.now()}`,
          );
        }
        toast.error(error instanceof Error ? error.message : "style brief generation failed.");
      } finally {
        setIsGeneratingStyleBrief(false);
      }
    })();
  }

  function generateLandingPage() {
    if (!creativeBrief.trim()) {
      toast.error("generate the style brief first.");
      return;
    }

    if (!canAfford(LANDING_PAGE_CREDIT_COST)) {
      openPaywall({
        actionLabel: "landing page generation",
        requiredCredits: LANDING_PAGE_CREDIT_COST,
      });
      return;
    }

    void (async () => {
      try {
        const nextPreviewId = await persistStyleDraft({
          nextCreativeBrief: creativeBrief,
        });
        router.push(`/manage/${nextPreviewId}?generate=1`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "couldn’t open the preview generator.");
      }
    })();
  }

  async function savePitch() {
    const client = supabase;
    if (!client || !generatedLandingPageCode) return;

    startTransition(async () => {
      const user = await getBrowserSessionUser(client);
      if (!user) {
        toast.error("sign in first.");
        return;
      }

      const prefix =
        user.user_metadata?.full_name?.toLowerCase().split(" ").join("-") ||
        user.email?.split("@")[0] ||
        "creator";
      const slug = `${slugify(prefix)}/${slugify(company)}`;
      const originalUrl = website || mapsSourceUrl || "https://www.google.com/maps";

      const { data, error } = await client
        .from("client_previews")
        .upsert({
          id: draftPreviewId ?? undefined,
          user_id: user.id,
          slug,
          client_name: company,
          original_url: originalUrl,
          template_id: font.mapsToTemplate,
          scraped_content: scrapedContent,
          processed_schema: processedSchema,
          generated_landing_page_data: generatedLandingPageData,
          generated_landing_page_code: generatedLandingPageCode,
          style_brief: creativeBrief,
          selected_style: selectedStyleSummary,
          brand_colors: palette.colors,
        } as never, { onConflict: "id" })
        .select("id")
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      const insertedPreview = data as { id: string } | null;
      if (!insertedPreview) {
        toast.error("pitch saved but no preview id came back.");
        return;
      }

      if (leadId) {
        await client
          .from("leads")
          .update({
            status: "draft",
            preview_id: insertedPreview.id,
          } as never)
          .eq("id", leadId);
      }

      await queryClient.invalidateQueries({ queryKey: dashboardOverviewQueryKey });
      toast.success("pitch created.");
      router.push(`/manage/${insertedPreview.id}`);
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] space-y-6">
      <SetupWarning title="Pitch creation needs your real `firecrawl-scrape`, `generate-style-brief`, and `generate-landing-page` edge functions." />

      <Card className="pitch_glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-4 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">new pitch</p>
              <h1 className="mt-2 text-3xl font-semibold">
                build the landing page in clear steps
              </h1>
            </div>
            <div className="w-full space-y-3 sm:max-w-[360px]">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-sky-700">
                  step {step} of {pitchSteps.length}
                </div>
                <button
                  type="button"
                  onClick={() => openPaywall()}
                  className="rounded-full border border-white/70 bg-white/72 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2B5F95] transition hover:bg-white/90"
                >
                  {formatCredits(availableCredits)} credits
                </button>
              </div>
              <Progress
                value={(step / pitchSteps.length) * 100}
                aria-label={`step ${step} of ${pitchSteps.length}`}
                classNames={{
                  track: "h-3 bg-sky-100/80",
                  indicator: "bg-gradient-to-r from-sky-500 via-blue-500 to-blue-600",
                }}
              />
            </div>
          </div>

          {step === 1 ? (
            isFetchingSource ? (
              <PitchGenericLoader
                label={isMapsFlow ? "prepping your source details" : "scraping the website"}
                quoteDelayMs={700}
              />
            ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm text-[rgba(10,15,26,0.52)]">company name</p>
                <PitchTextField
                  aria-label="company name"
                  placeholder="enter the company name"
                  value={company}
                  onValueChange={setCompany}
                />
              </div>
              <div className="space-y-2">
                <p className="text-sm text-[rgba(10,15,26,0.52)]">
                  {isMapsFlow ? "source url" : "website url"}
                </p>
                <PitchTextField
                  aria-label={isMapsFlow ? "source url" : "website url"}
                  placeholder={isMapsFlow ? "source url" : "enter the website url"}
                  value={isMapsFlow ? mapsSourceUrl ?? "" : website}
                  onValueChange={(value) =>
                    isMapsFlow ? setMapsSourceUrl(value) : setWebsite(value)
                  }
                  isReadOnly={isMapsFlow}
                />
              </div>
              {isMapsFlow ? (
                <div className="md:col-span-2">
                  <PitchTextAreaField
                    label="google maps details"
                    description="this becomes the raw source that ai works from"
                    minRows={10}
                    value={mapsSourceText}
                    onValueChange={setMapsSourceText}
                    classNames={cleanTextareaClasses}
                  />
                </div>
              ) : null}
              <div className="md:col-span-2">
                <PitchButton
                  color="primary"
                  radius="full"
                  isLoading={isFetchingSource || isPending}
                  isDisabled={isFetchingSource || isPending}
                  onPress={goToScrapeReview}
                >
                  {isMapsFlow ? "continue with source data" : "scrape website data"}
                </PitchButton>
              </div>
            </div>
            )
          ) : null}

          {step === 2 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 2</p>
                <h2 className="mt-2 text-2xl font-semibold">
                  choose the hardcoded palette and font family
                </h2>
                <p className="mt-2 max-w-3xl text-sm text-foreground-600">
                  once you pick these, we’ll send the source data and your choices into OpenAI to
                  generate the landing page content and structure.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">style combinations</p>
                    <p className="mt-2 text-sm text-foreground-600">
                      pick one combo and we’ll set both the color palette and font together.
                    </p>
                  </div>
                </div>

                <PitchHorizontalScroll step={224}>
                    {pitchStyleCombos.map((combo) => {
                      const comboPalette = getPitchPalette(combo.paletteId);
                      const comboFont = getPitchFont(combo.fontId);
                      const isSelected = selectedComboId === combo.id;

                      return (
                        <button
                          key={combo.id}
                          type="button"
                          onClick={() => {
                            setSelectedPalette(combo.paletteId);
                            setSelectedFont(combo.fontId);
                          }}
                          className="w-[12.75rem] shrink-0 text-left xl:w-[13rem]"
                        >
                          <Card
                            className={`h-[17rem] rounded-[20px] border border-white/70 bg-[rgba(255,255,255,0.82)] transition-all ${
                              isSelected
                                ? "ring-2 ring-primary bg-primary/5 shadow-[0_18px_44px_rgba(77,166,255,0.18)]"
                                : "hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                            }`}
                          >
                            <CardBody className="flex h-full flex-col gap-3 p-3.5">
                              <div className="overflow-hidden rounded-[16px] border border-white/80 bg-[#f7f7f5]">
                                <div className="grid h-24 grid-cols-5">
                                  {[
                                    comboPalette.colors[0],
                                    comboPalette.colors[0],
                                    comboPalette.colors[1],
                                    comboPalette.colors[1],
                                    comboPalette.colors[2],
                                  ].map((color, index) => (
                                    <span
                                      key={`${combo.id}-${color}-${index}`}
                                      className="h-full"
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </div>
                              </div>

                              <div className="flex min-h-0 flex-1 flex-col space-y-1">
                                <div className="flex items-center justify-between gap-3">
                                  <p className={`line-clamp-2 min-h-[2.7rem] text-[1.25rem] leading-none tracking-[-0.05em] text-[#0A0F1A] ${comboFont.className}`}>
                                    {combo.label}
                                  </p>
                                </div>
                                <p className={`text-[0.72rem] uppercase tracking-[0.16em] text-[rgba(10,15,26,0.74)] ${comboFont.className}`}>
                                  {comboFont.name}
                                </p>
                                <p className="line-clamp-3 pt-0.5 text-[0.82rem] leading-5 text-foreground-600">
                                  {combo.caption}
                                </p>
                              </div>
                            </CardBody>
                          </Card>
                        </button>
                      );
                    })}
                </PitchHorizontalScroll>
              </div>

              <div className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">color palette</p>
                    <p className="mt-2 text-sm text-foreground-600">
                      tweak the combo with a different color system if you want.
                    </p>
                  </div>
                </div>

                <PitchHorizontalScroll step={216}>
                  {pitchPalettes.map((paletteOption) => {
                    const isSelected = selectedPalette === paletteOption.id;
                    const previewColors = [
                      paletteOption.colors[0],
                      paletteOption.colors[1] ?? paletteOption.colors[0],
                      paletteOption.colors[2] ?? paletteOption.colors[1] ?? paletteOption.colors[0],
                      paletteOption.colors[3] ?? paletteOption.colors[2] ?? paletteOption.colors[1] ?? paletteOption.colors[0],
                      paletteOption.colors[4] ?? paletteOption.colors[paletteOption.colors.length - 1],
                    ];

                    return (
                      <button
                        key={paletteOption.id}
                        type="button"
                        onClick={() => setSelectedPalette(paletteOption.id)}
                        className="w-[12rem] shrink-0 text-left xl:w-[12.25rem]"
                      >
                        <Card
                          className={`h-[12.75rem] rounded-[20px] border border-white/70 bg-[rgba(255,255,255,0.82)] transition-all ${
                            isSelected
                              ? "ring-2 ring-primary bg-primary/5 shadow-[0_18px_44px_rgba(77,166,255,0.18)]"
                              : "hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                          }`}
                        >
                          <CardBody className="flex h-full flex-col gap-3 p-3.5">
                            <div className="overflow-hidden rounded-[16px] border border-white/80 bg-[#f7f7f5]">
                              <div className="grid h-28 grid-cols-5">
                                {previewColors.map((color, index) => (
                                  <span
                                    key={`${paletteOption.id}-${color}-${index}`}
                                    className="h-full"
                                    style={{ backgroundColor: color }}
                                  />
                                ))}
                              </div>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-3">
                                <p className="line-clamp-2 text-[1.05rem] font-semibold leading-tight text-[#0A0F1A]">
                                  {paletteOption.name}
                                </p>
                              </div>
                              <p className="line-clamp-2 text-xs leading-5 text-foreground-600">
                                {paletteOption.description}
                              </p>
                            </div>
                          </CardBody>
                        </Card>
                      </button>
                    );
                  })}
                </PitchHorizontalScroll>
              </div>

              <div className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">font family</p>
                    <p className="mt-2 text-sm text-foreground-600">
                      browse more type directions after picking a combo.
                    </p>
                  </div>
                </div>

                <PitchHorizontalScroll step={280}>
                  {pitchFonts.map((fontOption) => {
                    const isSelected = selectedFont === fontOption.id;

                    return (
                      <button
                        key={fontOption.id}
                        type="button"
                        onClick={() => setSelectedFont(fontOption.id)}
                        className="w-[15.25rem] shrink-0 text-left"
                      >
                        <Card
                          className={`h-[12.75rem] rounded-[20px] border border-white/70 bg-[rgba(255,255,255,0.82)] transition-all ${
                            isSelected
                              ? "ring-2 ring-primary bg-primary/5 shadow-[0_18px_44px_rgba(77,166,255,0.18)]"
                              : "hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                          }`}
                        >
                          <CardBody className="flex h-full flex-col gap-3 p-3.5">
                            <div className="flex min-h-[5.1rem] items-center overflow-visible rounded-[16px] border border-white/80 bg-[#f7f7f5] px-4 py-3.5">
                              <p className={`line-clamp-2 overflow-visible pt-0.5 text-[1.7rem] leading-[1.05] tracking-[-0.05em] text-[#0A0F1A] ${fontOption.className}`}>
                                Ag
                              </p>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-3">
                                <p className="line-clamp-2 text-[1rem] font-semibold leading-tight text-[#0A0F1A]">
                                  {fontOption.name}
                                </p>
                              </div>
                              <p className="line-clamp-3 text-xs leading-5 text-foreground-600">
                                {fontOption.description}
                              </p>
                            </div>
                          </CardBody>
                        </Card>
                      </button>
                    );
                  })}
                </PitchHorizontalScroll>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="h-full rounded-[24px] border border-[rgba(10,15,26,0.1)] bg-[rgba(255,255,255,0.42)] p-4 shadow-[0_18px_44px_rgba(148,163,184,0.08)]">
                  <div className="space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                        design philosophy
                      </p>
                      <p className="mt-2 text-sm text-foreground-600">
                        choose the overall tone and composition logic for the page.
                      </p>
                    </div>
                  </div>

                  <PitchHorizontalScroll step={180}>
                    {visibleDesignPhilosophies.map((item) => (
                      (() => {
                        const visual = getPreviewVisual(item.id, philosophyPreviewStyles["premium-minimal"], philosophyPreviewStyles);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedPhilosophy(item.id)}
                            className="w-[14.5rem] shrink-0 text-left"
                          >
                            <Card
                              className={`h-[15rem] overflow-hidden rounded-[22px] border border-white/70 bg-[rgba(255,255,255,0.92)] transition-all ${
                                selectedPhilosophy === item.id
                                  ? "ring-2 ring-primary bg-primary/5 shadow-[0_18px_44px_rgba(77,166,255,0.18)]"
                                  : "hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                              }`}
                            >
                              <CardBody className="flex h-full flex-col gap-0 p-0">
                                <div className={`relative h-1/2 overflow-hidden ${visual.frame}`}>
                                  <div className={`absolute left-4 top-4 h-24 w-24 rounded-full blur-2xl ${visual.orb}`} />
                                  <div className="absolute inset-x-5 bottom-4 flex gap-2">
                                    <span className={`h-16 flex-1 rounded-[1.1rem] border border-white/55 ${visual.accent} opacity-95`} />
                                    <span className="h-16 w-14 rounded-[1.1rem] border border-white/55 bg-white/50" />
                                  </div>
                                  <div className="absolute right-5 top-5 h-10 w-10 rounded-full border border-white/60 bg-white/40" />
                                </div>
                                <div className="flex h-1/2 flex-col justify-center p-4">
                                  <div>
                                    <p className="line-clamp-2 text-[1.05rem] font-semibold leading-tight text-[#0A0F1A]">
                                      {item.name}
                                    </p>
                                    <p className="mt-2 line-clamp-3 text-[0.84rem] leading-6 text-[rgba(10,15,26,0.68)]">
                                      {item.description}
                                    </p>
                                  </div>
                                </div>
                              </CardBody>
                            </Card>
                          </button>
                        );
                      })()
                    ))}
                  </PitchHorizontalScroll>
                </div>
                </div>

                <div className="h-full rounded-[24px] border border-[rgba(10,15,26,0.1)] bg-[rgba(255,255,255,0.42)] p-4 shadow-[0_18px_44px_rgba(148,163,184,0.08)]">
                  <div className="space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                        motion principle
                      </p>
                      <p className="mt-2 text-sm text-foreground-600">
                        pick the pacing and movement personality for the final page.
                      </p>
                    </div>
                  </div>

                  <PitchHorizontalScroll step={180}>
                    {visibleMotionPrinciples.map((item) => {
                      const visual = getPreviewVisual(item.id, motionPreviewStyles["crisp-spring"], motionPreviewStyles);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedMotion(item.id)}
                          className="w-[14.5rem] shrink-0 text-left"
                        >
                          <Card
                            className={`h-[15rem] overflow-hidden rounded-[22px] border border-white/70 bg-[rgba(255,255,255,0.92)] transition-all ${
                              selectedMotion === item.id
                                ? "ring-2 ring-primary bg-primary/5 shadow-[0_18px_44px_rgba(77,166,255,0.18)]"
                                : "hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                            }`}
                          >
                            <CardBody className="flex h-full flex-col gap-0 p-0">
                              <div className={`relative h-1/2 overflow-hidden ${visual.frame}`}>
                                <div className={`absolute left-5 top-5 h-20 w-20 rounded-full blur-2xl ${visual.orb}`} />
                                <div className="absolute inset-x-5 bottom-5 flex items-end gap-2">
                                  <span className={`h-8 flex-1 rounded-full border border-white/55 ${visual.accent}`} />
                                  <span className={`h-12 flex-1 rounded-full border border-white/55 ${visual.accent} opacity-85`} />
                                  <span className={`h-16 flex-1 rounded-full border border-white/55 ${visual.accent} opacity-75`} />
                                </div>
                                <div className="absolute right-5 top-5 h-8 w-16 rounded-full border border-white/60 bg-white/40" />
                              </div>
                              <div className="flex h-1/2 flex-col justify-center p-4">
                                <div>
                                  <p className="line-clamp-2 text-[1.05rem] font-semibold leading-tight text-[#0A0F1A]">
                                    {item.name}
                                  </p>
                                  <p className="mt-2 line-clamp-3 text-[0.84rem] leading-6 text-[rgba(10,15,26,0.68)]">
                                    {item.description}
                                  </p>
                                </div>
                              </div>
                            </CardBody>
                          </Card>
                        </button>
                      );
                    })}
                  </PitchHorizontalScroll>
                </div>
                </div>
              </div>

              <PitchTextAreaField
                label="extra instructions for OpenAI"
                description="optional notes about vibe, audience, offer, or anything you want emphasized"
                minRows={5}
                value={aiNotes}
                onValueChange={setAiNotes}
                classNames={cleanTextareaClasses}
              />

              <Card className="w-full rounded-[24px] border border-white/70 bg-[rgba(255,255,255,0.82)]">
                <CardBody className="gap-4 p-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                      generation path
                    </p>
                    <p className="mt-2 text-sm text-foreground-600">
                      pick the credit path you want before we move into the AI-generated brief.
                    </p>
                  </div>

                  <div className="grid gap-3 lg:grid-cols-2">
                    {buildPackageOptions.map((option) => {
                      const isSelected = selectedBuildPackage === option.id;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setSelectedBuildPackage(option.id)}
                          className={`rounded-[20px] border p-4 text-left transition ${
                            isSelected
                              ? "border-[#4DA6FF]/60 bg-[#4DA6FF]/8 shadow-[0_18px_44px_rgba(77,166,255,0.14)]"
                              : "border-white/80 bg-[#f7f7f5] hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(148,163,184,0.14)]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">
                                {option.eyebrow}
                              </p>
                              <p className="mt-2 text-lg font-semibold text-[#0A0F1A]">
                                {option.label}
                              </p>
                            </div>
                            <Chip
                              size="sm"
                              variant="flat"
                              className={
                                isSelected
                                  ? "border border-[#4DA6FF]/30 bg-[#4DA6FF]/14 text-[#0A0F1A]"
                                  : "border border-white/80 bg-white text-[rgba(10,15,26,0.7)]"
                              }
                            >
                              total {formatCredits(option.totalCost)}
                            </Chip>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-foreground-600">
                            {option.description}
                          </p>
                          <p className="mt-4 text-xs uppercase tracking-[0.22em] text-foreground-400">
                            pay now {formatCredits(option.briefCost)} · later {formatCredits(LANDING_PAGE_CREDIT_COST)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </CardBody>
              </Card>

              <Card className="w-full rounded-[24px] border border-white/70 bg-[rgba(255,255,255,0.82)]">
                <CardBody className="gap-4 p-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">selected setup</p>
                    <p className="mt-2 text-lg font-semibold text-[#0A0F1A]">
                      {palette.name} + {font.name}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-[18px] border border-white/80 bg-[#f7f7f5]">
                    <div className="grid h-14 grid-cols-5">
                      {[
                        palette.colors[0],
                        palette.colors[1] ?? palette.colors[0],
                        palette.colors[2] ?? palette.colors[1] ?? palette.colors[0],
                        palette.colors[3] ?? palette.colors[2] ?? palette.colors[1] ?? palette.colors[0],
                        palette.colors[4] ?? palette.colors[palette.colors.length - 1],
                      ].map((color, index) => (
                        <span
                          key={`${palette.id}-${color}-${index}`}
                          className="h-full"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                        <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">design philosophy</p>
                        <p className="mt-2 text-base font-semibold text-[#0A0F1A]">{philosophy.name}</p>
                        <p className="mt-1.5 text-sm leading-6 text-foreground-600">{philosophy.description}</p>
                      </div>

                      <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                        <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">cursor design</p>
                        <p className="mt-2 text-base font-semibold text-[#0A0F1A]">{selectedCursor.name}</p>
                        <p className="mt-1.5 text-sm leading-6 text-foreground-600">{selectedCursor.description}</p>
                      </div>

                      <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5 sm:col-span-2 xl:col-span-1">
                        <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">motion principle</p>
                        <p className="mt-2 text-base font-semibold text-[#0A0F1A]">{motion.name}</p>
                        <p className="mt-1.5 text-sm leading-6 text-foreground-600">{motion.description}</p>
                      </div>
                  </div>
                </CardBody>
              </Card>

              <Card className="w-full rounded-[24px] border border-white/70 bg-[rgba(255,255,255,0.82)]">
                <CardBody className="gap-3 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">credit costs</p>
                      <p className="mt-2 text-lg font-semibold text-[#0A0F1A]">
                        {formatCredits(availableCredits)} credits available
                      </p>
                    </div>
                    <PitchButton variant="light" onPress={() => openPaywall()}>
                      add credits
                    </PitchButton>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                      <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">brief step</p>
                      <p className="mt-2 text-base font-semibold text-[#0A0F1A]">
                        {formatCredits(selectedBriefCost)} credits
                      </p>
                    </div>
                    <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                      <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">landing page</p>
                      <p className="mt-2 text-base font-semibold text-[#0A0F1A]">
                        {formatCredits(LANDING_PAGE_CREDIT_COST)} credits
                      </p>
                    </div>
                  </div>
                  <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                    <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">selected path total</p>
                    <p className="mt-2 text-base font-semibold text-[#0A0F1A]">
                      {selectedBuildOption.label} · {formatCredits(selectedTotalCost)} credits
                    </p>
                  </div>
                </CardBody>
              </Card>

              <div className="flex flex-wrap gap-3 pt-1">
                <PitchButton radius="full" variant="bordered" onPress={() => setStep(1)}>
                  back
                </PitchButton>
                <PitchButton
                  color="primary"
                  radius="full"
                  isLoading={isGeneratingStyleBrief}
                  isDisabled={isGeneratingStyleBrief}
                  onPress={generateStyleBrief}
                >
                  {selectedBuildPackage === "full_creative"
                    ? `generate full creative brief · ${formatCredits(selectedBriefCost)} credits`
                    : `generate hosted rebuild brief · ${formatCredits(selectedBriefCost)} credits`}
                </PitchButton>
              </div>

              {isGeneratingStyleBrief ? (
                <PitchGenericLoader
                  label="openai is writing the style brief"
                  quoteDelayMs={700}
                />
              ) : null}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 3</p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {selectedBuildPackage === "full_creative" ? "full creative brief" : "hosted rebuild brief"}
                </h2>
                <p className="mt-2 max-w-3xl text-sm text-foreground-600">
                  {selectedBuildPackage === "full_creative"
                    ? "we’re building the deeper creative brief first, then using that saved direction to generate the landing page."
                    : "we’re generating the lighter hosted rebuild brief first, then using it to generate the landing page here."}
                </p>
              </div>

              <Card className="w-full rounded-[24px] border border-white/70 bg-[rgba(255,255,255,0.82)]">
                <CardBody className="gap-4 p-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">selected style</p>
                    <p className="mt-2 text-lg font-semibold text-[#0A0F1A]">
                      {palette.name} + {font.name}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-[18px] border border-white/80 bg-[#f7f7f5]">
                    <div className="grid h-14 grid-cols-5">
                      {[
                        palette.colors[0],
                        palette.colors[1] ?? palette.colors[0],
                        palette.colors[2] ?? palette.colors[1] ?? palette.colors[0],
                        palette.colors[3] ?? palette.colors[2] ?? palette.colors[1] ?? palette.colors[0],
                        palette.colors[4] ?? palette.colors[palette.colors.length - 1],
                      ].map((color, index) => (
                        <span
                          key={`${palette.id}-${color}-${index}-step3`}
                          className="h-full"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                      <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">design philosophy</p>
                      <p className="mt-2 text-base font-semibold text-[#0A0F1A]">{philosophy.name}</p>
                    </div>
                    <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                      <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">motion principle</p>
                      <p className="mt-2 text-base font-semibold text-[#0A0F1A]">{motion.name}</p>
                    </div>
                    <div className="rounded-[18px] border border-white/80 bg-[#f7f7f5] p-3.5">
                      <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">notes</p>
                      <p className="mt-2 text-sm leading-6 text-foreground-600">
                        {aiNotes.trim() ? aiNotes : "no extra notes added"}
                      </p>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {isGeneratingStyleBrief ? (
                <div className="space-y-3">
                  <PitchGenericLoader
                    label="openai is writing the style brief"
                    quoteDelayMs={700}
                  />
                  <p className="text-center text-sm text-foreground-500">
                    this can take up to 2 minutes.
                  </p>
                </div>
              ) : (
                <Card className="rounded-[24px] border border-blue-200 bg-blue-50/70">
                  <CardBody className="gap-2 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-blue-700">status</p>
                    <p className="text-lg font-semibold text-[#0A0F1A]">
                      {creativeBrief ? "style brief is ready" : "generate the style brief to continue"}
                    </p>
                    <p className="text-sm leading-6 text-foreground-600">
                      {creativeBrief
                        ? `your ${selectedBuildOption.label} is ready, so you can move straight into landing page generation.`
                        : "once the brief is ready, we’ll unlock the next step here."}
                    </p>
                  </CardBody>
                </Card>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <PitchButton radius="full" variant="bordered" onPress={() => setStep(2)}>
                  back
                </PitchButton>
                <PitchButton
                  color="primary"
                  radius="full"
                  isDisabled={isGeneratingStyleBrief || !creativeBrief}
                  onPress={generateLandingPage}
                  className={
                    creativeBrief
                      ? "border border-[#4DA6FF]/20 bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_12px_30px_rgba(77,166,255,0.24)]"
                      : "border border-slate-200 bg-slate-100 text-slate-400 shadow-none data-[disabled=true]:border-slate-200 data-[disabled=true]:bg-slate-100 data-[disabled=true]:text-slate-400"
                  }
                >
                  generate landing page · {formatCredits(LANDING_PAGE_CREDIT_COST)} credits
                </PitchButton>
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

export default function NewPitchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4 md:p-6">
          <PitchGenericLoader label="loading the pitch flow" />
        </div>
      }
    >
      <NewPitchContent />
    </Suspense>
  );
}
