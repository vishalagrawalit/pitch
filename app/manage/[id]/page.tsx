"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody, Chip, Spinner } from "@heroui/react";
import {
  Code2,
  Download,
  Monitor,
  Sparkles,
  SendHorizontal,
  Smartphone,
  TabletSmartphone,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/dashboard-shell";
import { PitchGenericLoader } from "@/components/generic-loader";
import { PitchButton } from "@/components/ui/button";
import { PitchLargeTextAreaField, PitchTextAreaField } from "@/components/ui/fields";
import { getPitchTemplate } from "@/lib/pitch-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth, readFunctionError } from "@/lib/supabase/invoke";
import { cn, getBaseUrl } from "@/lib/utils";

type SavedStyleSelection = {
  paletteId: string;
  paletteName: string;
  fontId: string;
  fontName: string;
  philosophyId: string;
  philosophyName: string;
  motionId: string;
  motionName: string;
  notes: string;
};

type PreviewRow = {
  id: string;
  client_name: string;
  slug: string;
  original_url: string;
  template_id: string;
  status: "draft" | "sent" | "feedback_received";
  scraped_content: Record<string, unknown> | null;
  style_brief: string | null;
  selected_style: SavedStyleSelection | null;
  brand_colors: string[] | null;
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
  generated_landing_page_code: string | null;
};

type FeedbackRow = {
  id: string;
  feedback_text: string;
  client_name: string | null;
  created_at: string;
};

type StageStatus = "pending" | "running" | "completed" | "failed" | "skipped";
type GenerationStatus =
  | "queued"
  | "planning"
  | "generating_sections"
  | "assembling"
  | "retrying"
  | "polishing"
  | "partial"
  | "complete"
  | "failed";

type GenerationJobRow = {
  id: string;
  preview_id: string;
  status: GenerationStatus;
  current_stage: string;
  failure_message: string | null;
  completed_at: string | null;
};

type GenerationArtifactRow = {
  id: string;
  step: string;
  step_label: string;
  slot_index: number;
  target_step: string;
  status: StageStatus;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  output_text: string | null;
  updated_at: string;
};

type StageView = {
  stepNumber: number;
  stepKey: string;
  label: string;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage?: string;
};

type GenerationSnapshot = {
  jobId: string;
  previewId: string;
  status: GenerationStatus;
  currentStage: string;
  stages: StageView[];
  latestCode: string | null;
  failureMessage: string | null;
};

const generationStages = [
  { stepNumber: 0, stepKey: "prompt_0", label: "set the build rules" },
  { stepNumber: 1, stepKey: "prompt_1", label: "map the page flow" },
  { stepNumber: 2, stepKey: "prompt_2", label: "shape section 1" },
  { stepNumber: 3, stepKey: "prompt_3", label: "shape section 2" },
  { stepNumber: 4, stepKey: "prompt_4", label: "shape section 3" },
  { stepNumber: 5, stepKey: "prompt_5", label: "shape section 4" },
  { stepNumber: 6, stepKey: "prompt_6", label: "shape section 5" },
  { stepNumber: 7, stepKey: "prompt_7", label: "shape section 6" },
  { stepNumber: 8, stepKey: "prompt_8", label: "shape section 7" },
  { stepNumber: 9, stepKey: "prompt_9", label: "stitch the page together" },
  { stepNumber: 10, stepKey: "prompt_10", label: "repair rough edges" },
  { stepNumber: 11, stepKey: "prompt_11", label: "final creative pass" },
] as const;

const viewportWidths = {
  desktop: "100%",
  tablet: "820px",
  mobile: "390px",
} as const;

const viewportOptions = [
  { key: "desktop", label: "desktop", icon: Monitor },
  { key: "tablet", label: "tablet", icon: TabletSmartphone },
  { key: "mobile", label: "mobile", icon: Smartphone },
] as const;

function getArtifact(
  artifacts: GenerationArtifactRow[],
  step: string,
  slotIndex?: number | null,
  targetStep = "",
) {
  return artifacts.find(
    (artifact) =>
      artifact.step === step &&
      artifact.slot_index === (slotIndex ?? -1) &&
      artifact.target_step === targetStep,
  );
}

function deriveGenerationStages(artifacts: GenerationArtifactRow[]) {
  const planArtifact = getArtifact(artifacts, "prompt_1");
  let plannedSectionCount = 7;

  if (planArtifact?.output_text) {
    try {
      const parsed = JSON.parse(planArtifact.output_text) as { sections?: unknown[] };
      plannedSectionCount = Array.isArray(parsed.sections) ? Math.min(parsed.sections.length, 7) : 7;
    } catch {
      plannedSectionCount = 7;
    }
  }

  return generationStages.map((stage) => {
    if (stage.stepKey >= "prompt_2" && stage.stepKey <= "prompt_8") {
      const slotIndex = stage.stepNumber - 2;
      const artifact = getArtifact(artifacts, stage.stepKey, slotIndex);
      if (slotIndex >= plannedSectionCount) {
        return {
          stepNumber: stage.stepNumber,
          stepKey: stage.stepKey,
          label: stage.label,
          status: "skipped" as const,
          startedAt: null,
          completedAt: null,
        };
      }

      return {
        stepNumber: stage.stepNumber,
        stepKey: stage.stepKey,
        label: stage.label,
        status: artifact?.status ?? "pending",
        startedAt: artifact?.started_at ?? null,
        completedAt: artifact?.completed_at ?? null,
        errorMessage: artifact?.error_message ?? undefined,
      };
    }

    if (stage.stepKey === "prompt_10") {
      const repairArtifacts = artifacts
        .filter((artifact) => artifact.step === "prompt_10")
        .sort((left, right) => left.updated_at.localeCompare(right.updated_at));
      const latestRepair = repairArtifacts.at(-1);

      return {
        stepNumber: stage.stepNumber,
        stepKey: stage.stepKey,
        label: stage.label,
        status: latestRepair?.status ?? "pending",
        startedAt: latestRepair?.started_at ?? null,
        completedAt: latestRepair?.completed_at ?? null,
        errorMessage: latestRepair?.error_message ?? undefined,
      };
    }

    const artifact = getArtifact(artifacts, stage.stepKey);
    return {
      stepNumber: stage.stepNumber,
      stepKey: stage.stepKey,
      label: stage.label,
      status: artifact?.status ?? "pending",
      startedAt: artifact?.started_at ?? null,
      completedAt: artifact?.completed_at ?? null,
      errorMessage: artifact?.error_message ?? undefined,
    };
  });
}

export default function ManagePitchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const autoGenerateHandledRef = useRef(false);
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [codeDraft, setCodeDraft] = useState("");
  const [viewport, setViewport] = useState<keyof typeof viewportWidths>("desktop");
  const [canvasMode, setCanvasMode] = useState<"code" | "preview">("preview");
  const [designPrompt, setDesignPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingLandingPage, setIsGeneratingLandingPage] = useState(false);
  const [isApplyingDesignPrompt, setIsApplyingDesignPrompt] = useState(false);
  const [generationSnapshot, setGenerationSnapshot] = useState<GenerationSnapshot | null>(null);
  const [previewRefreshToken, setPreviewRefreshToken] = useState(0);
  const [isPending, startTransition] = useTransition();
  const isDesktopViewport = viewport === "desktop";

  const isGeneratedLayout = Boolean(preview?.generated_landing_page_code) || Boolean(
    preview?.generated_landing_page_data &&
      typeof preview.generated_landing_page_data === "object" &&
      (preview.generated_landing_page_data as { version?: unknown }).version === "v2",
  );

  const shouldAutogenerate = searchParams.get("generate") === "1";
  const stageRail = generationSnapshot?.stages ?? generationStages.map((stage) => ({
    stepNumber: stage.stepNumber,
    stepKey: stage.stepKey,
    label: stage.label,
    status: "pending" as const,
    startedAt: null,
    completedAt: null,
  }));
  const generationStatusLabel = generationSnapshot?.status.replace(/_/g, " ") ?? "idle";

  const startLandingPageGeneration = useCallback(async (previewRow: PreviewRow) => {
    const client = supabase;
    if (!client) return;
    if (!previewRow.style_brief?.trim()) {
      toast.error("style brief is missing on this preview.");
      return;
    }

    const {
      data: { session },
    } = await client.auth.getSession();

    if (!session?.access_token) {
      toast.error("sign in again, then try generating the landing page.");
      return;
    }

    setCanvasMode("code");
    setIsGeneratingLandingPage(true);
    setGenerationSnapshot(null);

    try {
      let finished = false;

      while (!finished) {
        const result = await invokeWithAuth<GenerationSnapshot & { error?: string }>(
          client,
          "generate-landing-page",
          {
            previewId: previewRow.id,
            creativeBrief: previewRow.style_brief,
          },
        );

        if (result.error) {
          throw result.error;
        }

        const snapshot = result.data;
        if (!snapshot) {
          throw new Error("landing page generation came back empty.");
        }

        setGenerationSnapshot(snapshot);

        if (snapshot.latestCode?.trim()) {
          setCodeDraft(snapshot.latestCode);
          setPreview((current) =>
            current
              ? {
                  ...current,
                  generated_landing_page_code: snapshot.latestCode,
                }
              : current,
          );
          setPreviewRefreshToken((current) => current + 1);
        }

        if (snapshot.status === "complete") {
          finished = true;
          toast.success("landing page code generated.");
        } else if (snapshot.status === "failed") {
          throw new Error(snapshot.failureMessage ?? "landing page generation failed.");
        } else {
          await new Promise((resolve) => setTimeout(resolve, 900));
        }
      }

      router.replace(`/manage/${previewRow.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "landing page generation failed.");
    } finally {
      setIsGeneratingLandingPage(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      setIsLoading(true);
      const [
        { data: previewData, error: previewError },
        { data: feedbackData, error: feedbackError },
        { data: jobData, error: jobError },
      ] =
        await Promise.all([
          client
            .from("client_previews")
            .select(
              "id, client_name, slug, original_url, template_id, status, scraped_content, style_brief, selected_style, brand_colors, processed_schema, generated_landing_page_data, generated_landing_page_code",
            )
            .eq("id", params.id)
            .single(),
          client
            .from("client_feedback")
            .select("id, feedback_text, client_name, created_at")
            .eq("preview_id", params.id)
            .order("created_at", { ascending: false }),
          client
            .from("landing_generation_jobs")
            .select("id, preview_id, status, current_stage, failure_message, completed_at")
            .eq("preview_id", params.id)
            .maybeSingle(),
        ]);

      if (previewError) {
        toast.error(previewError.message);
        setIsLoading(false);
        return;
      }

      if (feedbackError) {
        toast.error(feedbackError.message);
        setIsLoading(false);
        return;
      }

      if (jobError) {
        toast.error(jobError.message);
        setIsLoading(false);
        return;
      }

      const previewRow = previewData as PreviewRow | null;
      const feedbackRows = (feedbackData as FeedbackRow[] | null) ?? [];

      if (!previewRow) {
        setIsLoading(false);
        return;
      }

      setPreview(previewRow);
      setFeedback(feedbackRows);
      setCodeDraft(
        previewRow.generated_landing_page_code ??
          JSON.stringify(
            previewRow.generated_landing_page_data ?? previewRow.processed_schema ?? {},
            null,
            2,
          ),
      );

      if (jobData) {
        const { data: artifactData, error: artifactError } = await client
          .from("landing_generation_artifacts")
          .select("id, step, step_label, slot_index, target_step, status, error_message, started_at, completed_at, output_text, updated_at")
          .eq("job_id", (jobData as GenerationJobRow).id)
          .order("step", { ascending: true })
          .order("slot_index", { ascending: true });

        if (artifactError) {
          toast.error(artifactError.message);
          setIsLoading(false);
          return;
        }

        const artifacts = (artifactData as GenerationArtifactRow[] | null) ?? [];
        const latestCode =
          artifacts.find((artifact) => artifact.step === "prompt_11" && artifact.output_text)?.output_text ??
          artifacts.find((artifact) => artifact.step === "prompt_9" && artifact.output_text)?.output_text ??
          previewRow.generated_landing_page_code;

        setGenerationSnapshot({
          jobId: (jobData as GenerationJobRow).id,
          previewId: previewRow.id,
          status: (jobData as GenerationJobRow).status,
          currentStage: (jobData as GenerationJobRow).current_stage,
          stages: deriveGenerationStages(artifacts),
          latestCode,
          failureMessage: (jobData as GenerationJobRow).failure_message,
        });
      } else {
        setGenerationSnapshot(null);
      }

      setIsLoading(false);
    }

    void load();
  }, [params.id, supabase]);

  useEffect(() => {
    if (!preview || !shouldAutogenerate || autoGenerateHandledRef.current) return;
    autoGenerateHandledRef.current = true;
    void startLandingPageGeneration(preview);
  }, [preview, shouldAutogenerate, startLandingPageGeneration]);

  function saveUpdates() {
    const client = supabase!;
    if (!client || !preview) return;

    startTransition(async () => {
      let error: { message: string } | null = null;

      if (preview.generated_landing_page_code) {
        const updateResult = await client
          .from("client_previews")
          .update({
            template_id: preview.template_id,
            status: preview.status,
            generated_landing_page_code: codeDraft,
          } as never)
          .eq("id", preview.id);
        error = updateResult.error;
      } else {
        let parsed: Record<string, unknown> | null = null;

        try {
          parsed = codeDraft ? (JSON.parse(codeDraft) as Record<string, unknown>) : null;
        } catch {
          toast.error("content json needs to be valid.");
          return;
        }

        const updateResult = await client
          .from("client_previews")
          .update({
            template_id: preview.template_id,
            status: preview.status,
            processed_schema: parsed,
            generated_landing_page_data: parsed,
          } as never)
          .eq("id", preview.id);
        error = updateResult.error;
      }

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("pitch updated.");
    });
  }

  async function deletePreview() {
    const client = supabase!;
    if (!client || !preview) return;

    const { error } = await client.from("client_previews").delete().eq("id", preview.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    router.push("/dashboard/previews");
  }

  async function applyDesignPrompt() {
    const client = supabase;
    if (!client || !preview) return;

    const trimmedPrompt = designPrompt.trim();
    if (!trimmedPrompt) {
      toast.error("type a prompt first.");
      return;
    }

    const existingCode = codeDraft.trim() || preview.generated_landing_page_code?.trim();
    if (!existingCode) {
      toast.error("generate the landing page code first, then use the prompt box.");
      return;
    }

    setCanvasMode("code");
    setIsApplyingDesignPrompt(true);

    try {
      const result = await invokeWithAuth<{
        code?: string;
        error?: string;
      }>(client, "apply-design-prompt", {
        prompt: trimmedPrompt,
        existingCode,
        companyName: preview.client_name,
        originalUrl: preview.original_url,
        designPreferences: preview.selected_style
          ? {
              paletteName: preview.selected_style.paletteName,
              fontFamilyName: preview.selected_style.fontName,
              designPhilosophyName: preview.selected_style.philosophyName,
              motionPrincipleName: preview.selected_style.motionName,
              userNotes: preview.selected_style.notes,
            }
          : undefined,
      });

      if (result.error) {
        throw result.error;
      }

      const nextCode = result.data?.code?.trim();
      if (!nextCode) {
        throw new Error("the edge function came back without updated code.");
      }

      const { error } = await client
        .from("client_previews")
        .update({
          generated_landing_page_code: nextCode,
        } as never)
        .eq("id", preview.id);

      if (error) {
        throw new Error(error.message);
      }

      setCodeDraft(nextCode);
      setPreview((current) =>
        current
          ? {
              ...current,
              generated_landing_page_code: nextCode,
            }
          : current,
      );
      setDesignPrompt("");
      toast.success("prompt applied to the landing page.");
    } catch (error) {
      const message =
        typeof error === "object" && error !== null && "context" in error
          ? await readFunctionError(error)
          : error instanceof Error
            ? error.message
            : "design prompt failed.";
      toast.error(message);
    } finally {
      setIsApplyingDesignPrompt(false);
    }
  }

  return (
    <DashboardShell
      hideNavigation
      sidebarFooter={
        <div className="-mx-5 -mb-5 mt-auto px-5 pb-6 pt-9">
          <div className="flex items-end gap-2 rounded-[28px] border border-white/10 bg-[#2f2f31] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <PitchTextAreaField
              minRows={1}
              value={designPrompt}
              onValueChange={setDesignPrompt}
              placeholder="Ask anything"
              className="flex-1"
              classNames={{
                base: "h-auto self-center",
                mainWrapper: "flex min-h-[56px] items-center",
                inputWrapper:
                  "flex h-auto min-h-[40px] items-center border-0 bg-transparent px-0 py-0 shadow-none data-[hover=true]:border-0",
                input:
                  "my-auto h-auto resize-none break-words px-1 py-0 text-[0.95rem] leading-[1.45] tracking-[-0.02em] text-white placeholder:text-white/45 sm:text-[1rem]",
              }}
            />

            <PitchButton
              isIconOnly
              className="mb-1 h-12 w-12 min-w-12 shrink-0 self-end border-0 bg-white text-[#0A0F1A] shadow-none"
              isLoading={isApplyingDesignPrompt}
              onPress={applyDesignPrompt}
            >
              <SendHorizontal className="h-4 w-4" strokeWidth={2.4} />
            </PitchButton>
          </div>
        </div>
      }
    >
      <div className="min-h-[calc(100vh-7rem)]">
        <Card className="pitch_glass-panel overflow-hidden rounded-[32px] border-white/60">
          <CardBody className="gap-0 p-0">
            <div className="flex items-center justify-between border-b border-white/60 bg-white/75 px-6 py-4 backdrop-blur-xl">
              <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold text-[#0A0F1A] md:text-3xl">
                Preview
              </h1>

              <div className="hidden items-center gap-2 rounded-full border border-white/70 bg-white/68 p-1 shadow-sm md:flex">
                {viewportOptions.map((option) => {
                  const Icon = option.icon;
                  const selected = viewport === option.key;

                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setViewport(option.key)}
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full transition",
                        selected
                          ? "bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_10px_24px_rgba(77,166,255,0.28)]"
                          : "text-[rgba(10,15,26,0.58)] hover:bg-white/80 hover:text-[#0A0F1A]",
                      )}
                      aria-label={`Switch preview to ${option.label}`}
                      aria-pressed={selected}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 text-lg font-semibold text-[#0A0F1A]">
                <button
                  type="button"
                  onClick={() => setCanvasMode("code")}
                  className={cn(
                    "transition-colors",
                    canvasMode === "code" ? "text-[#0A0F1A]" : "text-[#0A0F1A]/55",
                  )}
                >
                  Code
                </button>
                <span className="text-[#0A0F1A]/35">|</span>
                <button
                  type="button"
                  onClick={() => setCanvasMode("preview")}
                  className={cn(
                    "transition-colors",
                    canvasMode === "preview" ? "text-[#0A0F1A]" : "text-[#0A0F1A]/55",
                  )}
                >
                  Preview
                </button>
                <a
                  href={preview ? `${getBaseUrl()}/${preview.slug}` : "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-3 text-[#0A0F1A]"
                  aria-label="Open preview in new tab"
                >
                  <Download className="h-7 w-7" strokeWidth={2} />
                </a>
              </div>
            </div>

            <div className="min-h-[calc(100vh-12rem)] bg-[linear-gradient(180deg,rgba(232,243,255,0.62),rgba(214,235,255,0.48))]">
              <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.2),rgba(255,255,255,0.06))]" />

                <div
                  className={cn(
                    "relative h-full pb-0",
                    isDesktopViewport ? "px-0 pt-0" : "px-3 pt-3 md:px-4 md:pt-4",
                  )}
                >
                  {isLoading ? (
                    <PitchGenericLoader label="loading this pitch" className={cn(isDesktopViewport ? "m-4" : "mb-4")} />
                  ) : null}
                  <div
                    className={cn(
                      "h-full overflow-hidden border border-white/70 bg-[linear-gradient(180deg,rgba(232,243,255,0.9),rgba(214,235,255,0.72))] shadow-[0_18px_70px_rgba(58,30,102,0.08)]",
                      isDesktopViewport ? "mx-0 min-h-[calc(100vh-12rem)] rounded-none border-x-0 border-b-0" : "mx-auto rounded-[34px]",
                    )}
                    style={{
                      width: viewportWidths[viewport],
                      maxWidth: "100%",
                    }}
                  >
                    {!isLoading && canvasMode === "preview" ? (
                      <iframe
                        src={preview ? `/${preview.slug}?embed=1&v=${previewRefreshToken}` : "about:blank"}
                        title={preview?.client_name ?? "preview"}
                        className={cn(
                          "block h-full min-h-[560px] w-full border-0 bg-white",
                          isDesktopViewport ? "rounded-none" : "rounded-[34px]",
                        )}
                        scrolling="yes"
                      />
                    ) : !isLoading ? (
                      <div className="h-full min-h-[560px] bg-[linear-gradient(180deg,rgba(248,250,255,0.96),rgba(239,244,255,0.92))] p-6">
                        <div className="mx-auto flex h-full max-w-[1400px] flex-col">
                          {isGeneratingLandingPage ? (
                            <div className="mb-5 rounded-[24px] border border-blue-200 bg-blue-50/70 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs uppercase tracking-[0.24em] text-blue-700">staged generation</p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]">
                                    openai is building this page in steps, and the preview refreshes whenever assembly lands.
                                  </p>
                                </div>
                                <Chip color="primary" variant="flat">
                                  {generationStatusLabel}
                                </Chip>
                              </div>
                            </div>
                          ) : isApplyingDesignPrompt ? (
                            <div className="mb-5 rounded-[24px] border border-blue-200 bg-blue-50/70 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs uppercase tracking-[0.24em] text-blue-700">design update</p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]">
                                    applying your latest prompt to the landing page code.
                                  </p>
                                </div>
                                <Chip color="primary" variant="flat">
                                  prompt running
                                </Chip>
                              </div>
                              <div className="mt-4">
                                <Spinner color="primary" label="applying prompt" labelColor="primary" />
                              </div>
                            </div>
                          ) : null}

                          <div className="mb-4 flex items-center gap-3">
                            <Code2 className="h-5 w-5 text-[#0A0F1A]/65" />
                            <p className="text-sm font-medium text-[#0A0F1A]/65">
                              generated landing page code
                            </p>
                          </div>

                          <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
                            <div className="rounded-[28px] border border-white/70 bg-white/78 p-4 shadow-[0_12px_30px_rgba(77,166,255,0.08)]">
                              <div className="flex items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs uppercase tracking-[0.24em] text-[#2B5F95]">generation path</p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]/70">
                                    every stage stays visible, even after the page is done.
                                  </p>
                                </div>
                                {isGeneratingLandingPage ? <Spinner size="sm" color="primary" /> : <Sparkles className="h-4 w-4 text-[#2B5F95]" />}
                              </div>

                              <div className="mt-5 space-y-3">
                                {stageRail.map((stage) => {
                                  const isRunning = stage.status === "running";
                                  const isComplete = stage.status === "completed";
                                  const isFailed = stage.status === "failed";
                                  const isSkipped = stage.status === "skipped";

                                  return (
                                    <div
                                      key={stage.stepKey}
                                      className={cn(
                                        "rounded-[22px] border px-3 py-3 transition",
                                        isComplete && "border-emerald-200 bg-emerald-50/80",
                                        isRunning && "border-blue-200 bg-blue-50/85",
                                        isFailed && "border-rose-200 bg-rose-50/85",
                                        isSkipped && "border-slate-200 bg-slate-50/70",
                                        !isComplete && !isRunning && !isFailed && !isSkipped && "border-white/70 bg-white/70",
                                      )}
                                    >
                                      <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                          <div
                                            className={cn(
                                              "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold uppercase",
                                              isComplete && "bg-emerald-500 text-white",
                                              isRunning && "bg-blue-500 text-white",
                                              isFailed && "bg-rose-500 text-white",
                                              isSkipped && "bg-slate-300 text-slate-700",
                                              !isComplete && !isRunning && !isFailed && !isSkipped && "bg-[#E8F3FF] text-[#2B5F95]",
                                            )}
                                          >
                                            {stage.stepNumber}
                                          </div>
                                          <div>
                                            <p className="text-sm font-semibold capitalize text-[#0A0F1A]">{stage.label}</p>
                                            <p className="text-xs capitalize text-[#0A0F1A]/55">{stage.status}</p>
                                          </div>
                                        </div>
                                        {isRunning ? <Spinner size="sm" color="primary" /> : null}
                                      </div>
                                      {stage.errorMessage ? (
                                        <p className="mt-2 text-xs leading-5 text-rose-700">{stage.errorMessage}</p>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <PitchLargeTextAreaField
                              value={codeDraft}
                              onValueChange={setCodeDraft}
                              placeholder={preview?.generated_landing_page_code ? "generated landing page code" : "processed content json"}
                              className="min-h-0 flex-1"
                              minRows={30}
                            />
                          </div>
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[24px] bg-white/70 p-4">
                            <div className="text-sm text-foreground-700">
                              {preview
                                ? isGeneratedLayout
                                  ? "this preview is using the ai-generated layout data."
                                  : `${getPitchTemplate(preview.template_id).headingFontLabel} headlines + ${getPitchTemplate(preview.template_id).bodyFontLabel} body copy`
                                : "code preview"}
                            </div>
                            <div className="flex flex-wrap gap-3">
                              <PitchButton
                                color="primary"
                                radius="full"
                                isLoading={isPending}
                                onPress={saveUpdates}
                              >
                                save changes
                              </PitchButton>
                              <PitchButton radius="full" variant="light" onPress={deletePreview}>
                                delete pitch
                              </PitchButton>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                    {!isLoading && !preview ? (
                      <div className="flex min-h-[560px] items-center justify-center p-8 text-center text-sm text-foreground-600">
                        we couldn’t find that pitch anymore.
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </DashboardShell>
  );
}
