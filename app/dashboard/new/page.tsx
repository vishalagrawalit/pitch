"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardBody,
  Chip,
  Progress,
  Spinner,
} from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { dashboardOverviewQueryKey } from "@/hooks/useDashboardOverview";
import { Button } from "@/components/ui/button";
import { LargeTextAreaField, TextAreaField, TextField } from "@/components/ui/fields";
import { HorizontalScroll } from "@/components/ui/horizontal-scroll";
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
import { appEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth } from "@/lib/supabase/invoke";
import { slugify } from "@/lib/utils";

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

function extractMarkdownPreview(scrapedContent: Record<string, unknown> | null) {
  const markdown = typeof scrapedContent?.markdown === "string" ? scrapedContent.markdown : "";
  return markdown.slice(0, 2500);
}

function extractDetectedColors(scrapedContent: Record<string, unknown> | null) {
  const branding = scrapedContent?.branding;
  if (!branding || typeof branding !== "object") return [];
  const colors = (branding as { colors?: unknown }).colors;
  return Array.isArray(colors) ? colors.filter((value) => typeof value === "string") : [];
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
  scraped_content?: Record<string, unknown> | null;
  status?: "new" | "draft" | "pitched" | "converted";
};

type ProcessContentPayload = {
  scrapedContent?: Record<string, unknown>;
  brandColors?: string[];
  customInput?: string;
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
  schema?: Record<string, unknown> | null;
  creativeBriefRequest?: string;
  creativeBrief?: string;
};

type ProcessContentStreamEvent =
  | {
      type: "status";
      stage: string;
      message: string;
    }
  | {
      type: "creativeBriefRequest";
      value: string;
    }
  | {
      type: "creativeBrief";
      value: string;
    }
  | {
      type: "previewCodeChunk";
      value: string;
    }
  | {
      type: "result";
      payload: {
        schema?: Record<string, unknown> | null;
        creativeBriefRequest?: string;
        creativeBrief?: string;
      };
    }
  | {
      type: "error";
      message: string;
    };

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

async function invokeProcessContentStream(
  sessionToken: string,
  payload: ProcessContentPayload,
  onEvent: (event: ProcessContentStreamEvent) => void,
) {
  const response = await fetch(`${appEnv.supabaseUrl}/functions/v1/process-content`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sessionToken}`,
      apikey: appEnv.supabasePublishableKey,
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify({
      ...payload,
      stream: true,
    }),
  });

  if (!response.ok) {
    let message = "AI processing failed.";

    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) {
        message = data.error;
      }
    } catch {
      const text = await response.text();
      if (text.trim()) {
        message = text;
      }
    }

    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("streaming response was empty.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let resultPayload: ProcessContentResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const event = JSON.parse(trimmed) as ProcessContentStreamEvent;
      onEvent(event);

      if (event.type === "result") {
        resultPayload = event.payload;
      }

      if (event.type === "error") {
        throw new Error(event.message);
      }
    }
  }

  const finalLine = buffer.trim();
  if (finalLine) {
    const event = JSON.parse(finalLine) as ProcessContentStreamEvent;
    onEvent(event);

    if (event.type === "result") {
      resultPayload = event.payload;
    }

    if (event.type === "error") {
      throw new Error(event.message);
    }
  }

  if (!resultPayload) {
    throw new Error("stream finished before the landing page data was returned.");
  }

  return resultPayload;
}

function NewPitchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const autoStartHandledRef = useRef(false);
  const [step, setStep] = useState(1);
  const leadId = searchParams.get("leadId");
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
  const [creativeBriefRequest, setCreativeBriefRequest] = useState("");
  const [creativeBrief, setCreativeBrief] = useState("");
  const [streamedLandingPageCode, setStreamedLandingPageCode] = useState("");
  const [streamStatusMessages, setStreamStatusMessages] = useState<string[]>([]);
  const [activeStreamStage, setActiveStreamStage] = useState("");
  const [selectedPalette, setSelectedPalette] = useState<PitchPaletteId>("sunset-glow");
  const [selectedFont, setSelectedFont] = useState<PitchFontId>("space-grotesk");
  const [selectedPhilosophy, setSelectedPhilosophy] =
    useState<DesignPhilosophyId>("premium-minimal");
  const [selectedMotion, setSelectedMotion] = useState<MotionPrincipleId>("crisp-spring");
  const [aiNotes, setAiNotes] = useState("");
  const [isGeneratingLandingPage, setIsGeneratingLandingPage] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isMapsFlow = source === "maps";

  const palette = getPitchPalette(selectedPalette);
  const font = getPitchFont(selectedFont);
  const philosophy = getDesignPhilosophy(selectedPhilosophy);
  const motion = getMotionPrinciple(selectedMotion);
  const scrapedPreview = isMapsFlow ? mapsSourceText : extractMarkdownPreview(scrapedContent);
  const detectedColors = extractDetectedColors(scrapedContent);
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

  useEffect(() => {
    if (company.trim() || !website.trim()) return;
    const derivedCompany = getCompanyFromWebsite(website);
    if (derivedCompany) {
      setCompany(derivedCompany);
    }
  }, [company, website]);

  const saveLeadDraftSource = useCallback(async (sourceData: Record<string, unknown>) => {
    if (!leadId) return;

    const client = supabase;
    if (!client) return;

    const { error } = await client
      .from("leads")
      .update({
        status: "draft",
        scraped_content: sourceData,
      } as never)
      .eq("id", leadId)
      .in("status", ["new", "draft"]);

    if (error) {
      toast.error(error.message);
    }
  }, [leadId, supabase]);

  const goToScrapeReview = useCallback(() => {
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

    startTransition(async () => {
      if (isMapsFlow) {
        const mapsPayload = {
          source: "google-maps",
          markdown: mapsSourceText,
          metadata: {
            source_url: mapsSourceUrl,
          },
        };
        setScrapedContent(mapsPayload);
        await saveLeadDraftSource(mapsPayload);
        setStep(2);
        return;
      }

      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        if (leadId) {
          const { data: leadSourceData, error: leadSourceError } = await client
            .from("leads")
            .select("scraped_content, status")
            .eq("id", leadId)
            .eq("user_id", user.id)
            .maybeSingle();

          const leadSourceRow = leadSourceData as LeadSourceRow | null;

          if (!leadSourceError && leadSourceRow?.scraped_content) {
            setScrapedContent(leadSourceRow.scraped_content);
            if (leadSourceRow.status === "new") {
              await saveLeadDraftSource(leadSourceRow.scraped_content);
            }
            setStep(2);
            toast.success("we found saved source data on this lead, so we reused it.");
            return;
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
          await saveLeadDraftSource(existingPreviewRow.scraped_content as Record<string, unknown>);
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
      if (scrapePayload) {
        await saveLeadDraftSource(scrapePayload);
      }
      setStep(2);
      toast.success("site data scraped. take a look before we style it.");
    });
  }, [company, isMapsFlow, leadId, mapsSourceText, mapsSourceUrl, saveLeadDraftSource, supabase, website]);

  useEffect(() => {
    if (autoStart !== "website" || autoStartHandledRef.current) return;
    if (!website.trim() || !company.trim() || step !== 1 || isPending) return;

    autoStartHandledRef.current = true;
    goToScrapeReview();
  }, [autoStart, company, goToScrapeReview, isPending, step, website]);

  function goToDesignStep() {
    if (!scrapedPreview.trim()) {
      toast.error("there isn’t enough source data yet.");
      return;
    }

    setStep(3);
  }

  function generateLandingPage() {
    const client = supabase;
    if (!client) {
      toast.error("add Supabase env values first.");
      return;
    }

    setIsGeneratingLandingPage(true);

    const customInput = [
      isMapsFlow ? mapsSourceText : null,
      aiNotes.trim() ? `user notes for the landing page:\n${aiNotes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    const requestPayload: ProcessContentPayload = {
      scrapedContent: isMapsFlow ? undefined : scrapedContent ?? undefined,
      customInput: customInput || undefined,
      brandColors: palette.colors,
      designPreferences: {
        paletteName: palette.name,
        fontFamilyName: font.name,
        designPhilosophyName: philosophy.name,
        cursorDesignName: `${selectedCursor.name}: ${selectedCursor.description}`,
        motionPrincipleName: motion.name,
        userNotes: aiNotes,
      },
    };

    setCreativeBriefRequest("");
    setCreativeBrief("");
    setGeneratedLandingPageData(null);
    setProcessedSchema(null);
    setStreamedLandingPageCode("");
    setStreamStatusMessages(["queued up the landing page build"]);
    setActiveStreamStage("brief_request");

    void (async () => {
      try {
        const {
          data: { session },
        } = await client.auth.getSession();

        if (!session?.access_token) {
          throw new Error("sign in again, then try generating the landing page.");
        }

        const processPayload = await invokeProcessContentStream(
          session.access_token,
          requestPayload,
          (event) => {
            if (event.type === "status") {
              setActiveStreamStage(event.stage);
              setStreamStatusMessages((current) =>
                current[current.length - 1] === event.message ? current : [...current, event.message],
              );
              return;
            }

            if (event.type === "creativeBriefRequest") {
              setCreativeBriefRequest(event.value);
              return;
            }

            if (event.type === "creativeBrief") {
              setCreativeBrief(event.value);
              return;
            }

            if (event.type === "previewCodeChunk") {
              setStreamedLandingPageCode((current) => `${current}${event.value}`);
            }
          },
        );

        const schema = processPayload?.schema ?? null;
        setCreativeBriefRequest(processPayload?.creativeBriefRequest ?? "");
        setCreativeBrief(processPayload?.creativeBrief ?? "");
        setGeneratedLandingPageData(schema);
        setProcessedSchema(
          schema
            ? {
                generated_landing_page_data: schema,
                design_preferences: {
                  palette_id: palette.id,
                  palette_name: palette.name,
                  font_id: font.id,
                  font_name: font.name,
                },
                creative_brief_request: processPayload?.creativeBriefRequest ?? "",
                creative_brief: processPayload?.creativeBrief ?? "",
              }
            : null,
        );

        setStep(4);
        toast.success("landing page direction generated.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "landing page generation failed.");
      } finally {
        setIsGeneratingLandingPage(false);
      }
    })();
  }

  async function savePitch() {
    const client = supabase;
    if (!client || !processedSchema || !generatedLandingPageData) return;

    startTransition(async () => {
      const { data: authData } = await client.auth.getUser();
      if (!authData.user) {
        toast.error("sign in first.");
        return;
      }

      const prefix =
        authData.user.user_metadata?.full_name?.toLowerCase().split(" ").join("-") ||
        authData.user.email?.split("@")[0] ||
        "creator";
      const slug = `${slugify(prefix)}/${slugify(company)}`;
      const originalUrl = website || mapsSourceUrl || "https://www.google.com/maps";

      const { data, error } = await client
        .from("client_previews")
        .insert({
          user_id: authData.user.id,
          slug,
          client_name: company,
          original_url: originalUrl,
          template_id: font.mapsToTemplate,
          scraped_content: scrapedContent,
          processed_schema: processedSchema,
          generated_landing_page_data: generatedLandingPageData,
          saved_landing_page_prompt: creativeBrief,
          brand_colors: palette.colors,
        } as never)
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
            status: "pitched",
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
      <SetupWarning title="Pitch creation needs your real `firecrawl-scrape` and `process-content` edge functions." />

      <Card className="glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-4 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">new pitch</p>
              <h1 className="mt-2 text-3xl font-semibold">
                build the landing page in clear steps
              </h1>
            </div>
            <div className="w-full sm:max-w-48">
              <Progress value={(step / 4) * 100} color="primary" aria-label="progress" />
            </div>
          </div>

          {step === 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm text-[rgba(10,15,26,0.52)]">company name</p>
                <TextField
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
                <TextField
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
                  <TextAreaField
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
                <Button color="primary" radius="full" isLoading={isPending} onPress={goToScrapeReview}>
                  {isMapsFlow ? "continue with source data" : "scrape website data"}
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 2</p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    source data is ready
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-foreground-600">
                    here’s the raw material we scraped. this is what we’ll shape into the landing
                    page in the next step.
                  </p>
                </div>
                <Chip color="success" variant="flat">
                  data scraped
                </Chip>
              </div>

              {detectedColors.length ? (
                <div className="rounded-[24px] border border-white/60 bg-white/65 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                    colors found on the source site
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {detectedColors.slice(0, 5).map((color) => (
                      <div key={color} className="flex items-center gap-2 rounded-full bg-white px-3 py-2">
                        <span className="h-5 w-5 rounded-full border" style={{ backgroundColor: color }} />
                        <span className="text-sm">{color}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <LargeTextAreaField
                label={isMapsFlow ? "source details" : "scraped site content"}
                value={scrapedPreview}
                readOnly
                classNames={cleanTextareaClasses}
              />

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Button radius="full" variant="bordered" onPress={() => setStep(1)}>
                  back
                </Button>
                <Button color="primary" radius="full" onPress={goToDesignStep}>
                  continue to design choices
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 3</p>
                <h2 className="mt-2 text-2xl font-semibold">
                  choose the hardcoded palette and font family
                </h2>
                <p className="mt-2 max-w-3xl text-sm text-foreground-600">
                  once you pick these, we’ll send the scraped data and your choices into OpenAI to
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

                <HorizontalScroll step={224}>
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
                </HorizontalScroll>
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

                <HorizontalScroll step={216}>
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
                </HorizontalScroll>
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

                <HorizontalScroll step={280}>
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
                </HorizontalScroll>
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

                  <HorizontalScroll step={180}>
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
                  </HorizontalScroll>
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

                  <HorizontalScroll step={180}>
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
                  </HorizontalScroll>
                </div>
                </div>
              </div>

              <TextAreaField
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

              <div className="flex flex-wrap gap-3 pt-1">
                <Button radius="full" variant="bordered" onPress={() => setStep(2)}>
                  back
                </Button>
                <Button
                  color="primary"
                  radius="full"
                  isLoading={isGeneratingLandingPage}
                  onPress={generateLandingPage}
                >
                  generate landing page
                </Button>
              </div>

              {isGeneratingLandingPage ? (
                <Card className="glass-panel overflow-hidden rounded-[28px] border-white/60">
                  <CardBody className="gap-6 p-0">
                    <div className="border-b border-white/50 px-6 py-6">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">
                            live generation
                          </p>
                          <p className="mt-3 text-2xl font-semibold text-[#0A0F1A]">
                            watching the landing page take shape
                          </p>
                          <p className="mt-2 max-w-2xl text-sm leading-7 text-foreground-600">
                            we’re streaming the big creative brief first, then turning that into a
                            code preview and the final landing page data.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 rounded-full bg-white/80 px-4 py-2">
                          <Spinner color="primary" size="sm" />
                          <span className="text-sm text-foreground-600">
                            {streamStatusMessages[streamStatusMessages.length - 1] ?? "warming up"}
                          </span>
                        </div>
                      </div>
                      <Progress
                        isIndeterminate
                        color="primary"
                        className="mt-5 w-full"
                        aria-label="generating landing page"
                      />
                    </div>

                    <div className="grid gap-4 px-6 pb-6 lg:grid-cols-[320px_minmax(0,1fr)]">
                      <div className="rounded-[24px] border border-white/60 bg-white/72 p-4">
                        <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                          stages
                        </p>
                        <div className="mt-4 space-y-3">
                          {streamStatusMessages.map((message, index) => {
                            const isLatest = index === streamStatusMessages.length - 1;
                            return (
                              <div
                                key={`${message}-${index}`}
                                className={`rounded-[18px] border px-3 py-3 text-sm leading-6 ${
                                  isLatest
                                    ? "border-[#4f7cff]/25 bg-[#eef4ff] text-[#183153]"
                                    : "border-white/50 bg-white/70 text-foreground-600"
                                }`}
                              >
                                {message}
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-4 rounded-[18px] bg-[#0A0F1A] px-3 py-3 text-xs uppercase tracking-[0.22em] text-white/65">
                          active stage: {activeStreamStage.replace(/_/g, " ")}
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-[24px] border border-[#10213d] bg-[#08111f]">
                        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-white/45">
                              streamed code preview
                            </p>
                            <p className="mt-1 text-sm text-white/70">
                              built from the detailed `process-content` brief
                            </p>
                          </div>
                          <Chip
                            size="sm"
                            variant="flat"
                            className="border border-white/10 bg-white/10 text-white/72"
                          >
                            landing-page.tsx
                          </Chip>
                        </div>

                        <div className="max-h-[540px] overflow-auto px-4 py-4">
                          <pre className="whitespace-pre-wrap break-words font-mono text-[12px] leading-6 text-[#dbe7ff]">
                            <code>
                              {streamedLandingPageCode ||
                                "// waiting for the detailed creative brief before code starts streaming..."}
                              {streamedLandingPageCode ? (
                                <span className="animate-pulse text-[#8bb6ff]">|</span>
                              ) : null}
                            </code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 4</p>
                <h2 className="mt-2 text-2xl font-semibold">
                  landing page generated
                </h2>
                <p className="mt-2 max-w-3xl text-sm text-foreground-600">
                  the ai output is ready. save it and we’ll open the live preview manager.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Card className="glass-panel rounded-[28px] border-white/60">
                  <CardBody className="gap-3 p-5">
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">palette</p>
                    <p className="font-semibold">{palette.name}</p>
                  </CardBody>
                </Card>
                <Card className="glass-panel rounded-[28px] border-white/60">
                  <CardBody className="gap-3 p-5">
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">font</p>
                    <p className="font-semibold">{font.name}</p>
                  </CardBody>
                </Card>
                <Card className="glass-panel rounded-[28px] border-white/60">
                  <CardBody className="gap-3 p-5">
                    <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">fallback shell</p>
                    <p className="font-semibold">{font.mapsToTemplate}</p>
                  </CardBody>
                </Card>
              </div>

              <LargeTextAreaField
                label="generated landing page data"
                value={generatedLandingPageData ? JSON.stringify(generatedLandingPageData, null, 2) : ""}
                readOnly
                classNames={cleanTextareaClasses}
              />

              <LargeTextAreaField
                label="processed schema metadata"
                description="internal payload with the generated page data plus design choices and saved prompt references"
                value={processedSchema ? JSON.stringify(processedSchema, null, 2) : ""}
                readOnly
                classNames={cleanTextareaClasses}
              />

              <LargeTextAreaField
                label="saved openai request prompt"
                description="this is the exact first-pass prompt we send to OpenAI to generate the detailed creative brief"
                value={creativeBriefRequest}
                readOnly
                classNames={cleanTextareaClasses}
              />

              <LargeTextAreaField
                label="saved landing-page prompt"
                description="this is the detailed creative brief OpenAI used before generating the structured landing page data"
                value={creativeBrief}
                readOnly
                classNames={cleanTextareaClasses}
              />

              <LargeTextAreaField
                label="streamed landing page code preview"
                description="this is the live code panel generated from the detailed creative brief while the landing page was building"
                value={streamedLandingPageCode}
                readOnly
                classNames={{
                  ...cleanTextareaClasses,
                  input: "whitespace-pre-wrap break-all font-mono text-xs leading-6 text-[rgba(10,15,26,0.86)]",
                }}
              />

              <div className="flex flex-wrap gap-3 pt-1">
                <Button radius="full" variant="bordered" onPress={() => setStep(3)}>
                  back
                </Button>
                <Button color="primary" radius="full" isLoading={isPending} onPress={savePitch}>
                  save pitch
                </Button>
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
    <Suspense fallback={<div className="p-6 text-sm text-foreground-500">loading pitch flow...</div>}>
      <NewPitchContent />
    </Suspense>
  );
}
