"use client";

import { Suspense, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Input,
  Progress,
  Spinner,
  Textarea,
} from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import {
  getPitchFont,
  getPitchPalette,
  getCursorDesign,
  getDesignPhilosophy,
  getMotionPrinciple,
  cursorDesigns,
  designPhilosophies,
  motionPrinciples,
  pitchFonts,
  pitchPalettes,
  type CursorDesignId,
  type DesignPhilosophyId,
  type MotionPrincipleId,
  type PitchFontId,
  type PitchPaletteId,
} from "@/lib/pitch-data";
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

function NewPitchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [step, setStep] = useState(1);
  const leadId = searchParams.get("leadId");
  const source = searchParams.get("source");
  const contextKey = searchParams.get("contextKey");
  const mapsDraft = useMemo(() => readMapsDraft(contextKey), [contextKey]);
  const [company, setCompany] = useState(searchParams.get("company") ?? "");
  const [website, setWebsite] = useState(searchParams.get("website") ?? "");
  const [mapsSourceText, setMapsSourceText] = useState(mapsDraft.sourceText);
  const [mapsSourceUrl, setMapsSourceUrl] = useState<string | null>(mapsDraft.googleMapsUrl);
  const [scrapedContent, setScrapedContent] = useState<Record<string, unknown> | null>(null);
  const [processedSchema, setProcessedSchema] = useState<Record<string, unknown> | null>(null);
  const [creativeBriefRequest, setCreativeBriefRequest] = useState("");
  const [creativeBrief, setCreativeBrief] = useState("");
  const [selectedPalette, setSelectedPalette] = useState<PitchPaletteId>("sunset-glow");
  const [selectedFont, setSelectedFont] = useState<PitchFontId>("space-grotesk");
  const [selectedPhilosophy, setSelectedPhilosophy] =
    useState<DesignPhilosophyId>("premium-minimal");
  const [selectedCursor, setSelectedCursor] = useState<CursorDesignId>("soft-glow");
  const [selectedMotion, setSelectedMotion] = useState<MotionPrincipleId>("crisp-spring");
  const [aiNotes, setAiNotes] = useState("");
  const [isGeneratingLandingPage, setIsGeneratingLandingPage] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isMapsFlow = source === "maps";

  const palette = getPitchPalette(selectedPalette);
  const font = getPitchFont(selectedFont);
  const philosophy = getDesignPhilosophy(selectedPhilosophy);
  const cursor = getCursorDesign(selectedCursor);
  const motion = getMotionPrinciple(selectedMotion);
  const scrapedPreview = isMapsFlow ? mapsSourceText : extractMarkdownPreview(scrapedContent);
  const detectedColors = extractDetectedColors(scrapedContent);

  function goToScrapeReview() {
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
        setScrapedContent({
          source: "google-maps",
          markdown: mapsSourceText,
          metadata: {
            source_url: mapsSourceUrl,
          },
        });
        setStep(2);
        return;
      }

      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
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
      toast.success("site data scraped. take a look before we style it.");
    });
  }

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

    startTransition(async () => {
      try {
        const customInput = [
          isMapsFlow ? mapsSourceText : null,
          aiNotes.trim() ? `user notes for the landing page:\n${aiNotes.trim()}` : null,
        ]
          .filter(Boolean)
          .join("\n\n");

        const processResult = await invokeWithAuth(client, "process-content", {
          scrapedContent: isMapsFlow ? undefined : scrapedContent,
          customInput: customInput || undefined,
          brandColors: palette.colors,
          designPreferences: {
            paletteName: palette.name,
            fontFamilyName: font.name,
            designPhilosophyName: philosophy.name,
            cursorDesignName: cursor.name,
            motionPrincipleName: motion.name,
            userNotes: aiNotes,
          },
        });

        if (processResult.error) {
          toast.error(processResult.error.message);
          return;
        }

        const processPayload =
          (processResult.data as {
            schema?: Record<string, unknown> | null;
            creativeBriefRequest?: string;
            creativeBrief?: string;
          } | null) ?? null;

        const schema = processPayload?.schema ?? null;
        setCreativeBriefRequest(processPayload?.creativeBriefRequest ?? "");
        setCreativeBrief(processPayload?.creativeBrief ?? "");
        setProcessedSchema(
          schema
            ? {
                ...schema,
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
      } finally {
        setIsGeneratingLandingPage(false);
      }
    });
  }

  async function savePitch() {
    const client = supabase;
    if (!client || !processedSchema) return;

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
          generated_landing_page_data: processedSchema,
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

      toast.success("pitch created.");
      router.push(`/manage/${insertedPreview.id}`);
    });
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="Pitch creation needs your real `firecrawl-scrape` and `process-content` edge functions." />

      <Card className="glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">new pitch</p>
              <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
                build the landing page in clear steps
              </h1>
            </div>
            <div className="min-w-48">
              <Progress value={(step / 4) * 100} color="primary" aria-label="progress" />
            </div>
          </div>

          {step === 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="company name"
                value={company}
                onValueChange={setCompany}
                variant="bordered"
                radius="lg"
              />
              <Input
                label={isMapsFlow ? "source url" : "website url"}
                value={isMapsFlow ? mapsSourceUrl ?? "" : website}
                onValueChange={(value) => (isMapsFlow ? setMapsSourceUrl(value) : setWebsite(value))}
                variant="bordered"
                radius="lg"
                isReadOnly={isMapsFlow}
              />
              {isMapsFlow ? (
                <div className="md:col-span-2">
                  <Textarea
                    label="google maps details"
                    description="this becomes the raw source that ai works from"
                    minRows={10}
                    value={mapsSourceText}
                    onValueChange={setMapsSourceText}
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
                  <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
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

              <Textarea
                label={isMapsFlow ? "source details" : "scraped site content"}
                minRows={16}
                value={scrapedPreview}
                readOnly
              />

              <div className="flex gap-3">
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
                <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                  choose the hardcoded palette and font family
                </h2>
                <p className="mt-2 max-w-3xl text-sm text-foreground-600">
                  once you pick these, we’ll send the scraped data and your choices into OpenAI to
                  generate the landing page content and structure.
                </p>
              </div>

              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">color palette</p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pitchPalettes.map((paletteOption) => (
                    <button
                      key={paletteOption.id}
                      type="button"
                      onClick={() => setSelectedPalette(paletteOption.id)}
                      className="text-left"
                    >
                      <Card
                        className={`glass-panel rounded-[28px] border-white/60 transition-all ${
                          selectedPalette === paletteOption.id
                            ? "ring-2 ring-primary bg-primary/5 shadow-lg shadow-primary/15"
                            : ""
                        }`}
                      >
                        <CardBody className="gap-4 p-5">
                          <div className="flex gap-2">
                            {paletteOption.colors.map((color) => (
                              <span
                                key={color}
                                className="h-10 flex-1 rounded-2xl"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                                {paletteOption.name}
                              </p>
                              {selectedPalette === paletteOption.id ? (
                                <Chip color="primary" size="sm" variant="flat">
                                  selected
                                </Chip>
                              ) : null}
                            </div>
                            <p className="text-sm text-foreground-600">{paletteOption.description}</p>
                          </div>
                        </CardBody>
                      </Card>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">font family</p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {pitchFonts.map((fontOption) => (
                    <button
                      key={fontOption.id}
                      type="button"
                      onClick={() => setSelectedFont(fontOption.id)}
                      className="text-left"
                    >
                      <Card
                        className={`glass-panel rounded-[28px] border-white/60 transition-all ${
                          selectedFont === fontOption.id
                            ? "ring-2 ring-primary bg-primary/5 shadow-lg shadow-primary/15"
                            : ""
                        }`}
                      >
                        <CardBody className="gap-3 p-5">
                          <p className={`text-2xl font-semibold ${fontOption.className}`}>Aa</p>
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                                {fontOption.name}
                              </p>
                              {selectedFont === fontOption.id ? (
                                <Chip color="primary" size="sm" variant="flat">
                                  selected
                                </Chip>
                              ) : null}
                            </div>
                            <p className="text-sm text-foreground-600">{fontOption.description}</p>
                          </div>
                        </CardBody>
                      </Card>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                  design philosophy
                </p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {designPhilosophies.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedPhilosophy(item.id)}
                      className="text-left"
                    >
                      <Card
                        className={`glass-panel rounded-[28px] border-white/60 transition-all ${
                          selectedPhilosophy === item.id
                            ? "ring-2 ring-primary bg-primary/5 shadow-lg shadow-primary/15"
                            : ""
                        }`}
                      >
                        <CardBody className="gap-3 p-5">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                              {item.name}
                            </p>
                            {selectedPhilosophy === item.id ? (
                              <Chip color="primary" size="sm" variant="flat">
                                selected
                              </Chip>
                            ) : null}
                          </div>
                          <p className="text-sm text-foreground-600">{item.description}</p>
                        </CardBody>
                      </Card>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                    cursor design
                  </p>
                  <div className="grid gap-4">
                    {cursorDesigns.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedCursor(item.id)}
                        className="text-left"
                      >
                        <Card
                          className={`glass-panel rounded-[24px] border-white/60 transition-all ${
                            selectedCursor === item.id
                              ? "ring-2 ring-primary bg-primary/5 shadow-lg shadow-primary/15"
                              : ""
                          }`}
                        >
                          <CardBody className="gap-2 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-[family-name:var(--font-space-grotesk)] font-semibold">
                                {item.name}
                              </p>
                              {selectedCursor === item.id ? (
                                <Chip color="primary" size="sm" variant="flat">
                                  selected
                                </Chip>
                              ) : null}
                            </div>
                            <p className="text-sm text-foreground-600">{item.description}</p>
                          </CardBody>
                        </Card>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">
                    motion principle
                  </p>
                  <div className="grid gap-4">
                    {motionPrinciples.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedMotion(item.id)}
                        className="text-left"
                      >
                        <Card
                          className={`glass-panel rounded-[24px] border-white/60 transition-all ${
                            selectedMotion === item.id
                              ? "ring-2 ring-primary bg-primary/5 shadow-lg shadow-primary/15"
                              : ""
                          }`}
                        >
                          <CardBody className="gap-2 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-[family-name:var(--font-space-grotesk)] font-semibold">
                                {item.name}
                              </p>
                              {selectedMotion === item.id ? (
                                <Chip color="primary" size="sm" variant="flat">
                                  selected
                                </Chip>
                              ) : null}
                            </div>
                            <p className="text-sm text-foreground-600">{item.description}</p>
                          </CardBody>
                        </Card>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Textarea
                label="extra instructions for OpenAI"
                description="optional notes about vibe, audience, offer, or anything you want emphasized"
                minRows={5}
                value={aiNotes}
                onValueChange={setAiNotes}
              />

              <div className="rounded-[28px] border border-white/60 bg-white/65 p-5">
                <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">selected setup</p>
                <p className="mt-3 font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                  {palette.name} + {font.name}
                </p>
                <p className="mt-2 text-sm text-foreground-600">
                  {philosophy.name} philosophy, {cursor.name} cursor behavior, and {motion.name}{" "}
                  motion style will also be sent with the scraped data when we generate the landing
                  page.
                </p>
              </div>

              <div className="flex gap-3">
                <Button radius="full" variant="bordered" onPress={() => setStep(2)}>
                  back
                </Button>
                <Button color="primary" radius="full" isLoading={isPending} onPress={generateLandingPage}>
                  generate landing page
                </Button>
              </div>

              {isGeneratingLandingPage ? (
                <Card className="glass-panel rounded-[28px] border-white/60">
                  <CardBody className="items-center gap-4 p-8 text-center">
                    <Spinner color="primary" size="lg" />
                    <div>
                      <p className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                        generating your landing page direction
                      </p>
                      <p className="mt-2 max-w-2xl text-sm text-foreground-600">
                        this can take a little while because we’re creating a long-form creative
                        brief first, then turning that into the structured landing page data. give
                        it up to a few minutes.
                      </p>
                    </div>
                    <Progress isIndeterminate color="primary" className="w-full max-w-xl" aria-label="generating landing page" />
                  </CardBody>
                </Card>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">step 4</p>
                <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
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

              <Textarea
                label="generated landing page data"
                minRows={18}
                value={processedSchema ? JSON.stringify(processedSchema, null, 2) : ""}
                readOnly
              />

              <Textarea
                label="saved openai request prompt"
                description="this is the exact first-pass prompt we send to OpenAI to generate the detailed creative brief"
                minRows={18}
                value={creativeBriefRequest}
                readOnly
              />

              <Textarea
                label="saved landing-page prompt"
                description="this is the detailed creative brief OpenAI used before generating the structured landing page data"
                minRows={18}
                value={creativeBrief}
                readOnly
              />

              <div className="flex gap-3">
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
