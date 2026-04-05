"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody, Chip, Spinner } from "@heroui/react";
import {
  Code2,
  Download,
  Eye,
  Monitor,
  SendHorizontal,
  Smartphone,
  TabletSmartphone,
} from "lucide-react";
import { toast } from "sonner";

import { useCredits } from "@/components/credits-provider";
import { DashboardShell } from "@/components/dashboard-shell";
import { PitchGenericLoader } from "@/components/generic-loader";
import { PitchButton } from "@/components/ui/button";
import { PitchTextAreaField } from "@/components/ui/fields";
import { PitchProgressBar } from "@/components/ui/pitch-progress-bar";
import { LANDING_PAGE_CREDIT_COST, formatCredits } from "@/lib/credits";
import {
  getLandingGenerationStepDurationMs,
  landingGenerationSteps,
} from "@/lib/landing-generation-steps";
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
  metadata?: {
    tokenUsage?: {
      inputTokens?: number;
      outputTokens?: number;
      totalTokens?: number;
    };
  } | null;
};

type StageView = {
  stepNumber: number;
  stepKey: string;
  label: string;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage?: string;
  tokenUsage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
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

function formatDurationLabel(durationMs: number) {
  const minutes = Math.round(durationMs / 60_000);
  return `about ${minutes} min${minutes === 1 ? "" : "s"}`;
}

function formatRemainingLabel(remainingMs: number) {
  if (remainingMs <= 0) return "wrapping up now";
  if (remainingMs < 60_000) return "less than a minute left";

  const minutes = Math.ceil(remainingMs / 60_000);
  return `about ${minutes} min left`;
}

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
  return landingGenerationSteps.map((stage) => {
    if (stage.stepKey >= "prompt_2" && stage.stepKey <= "prompt_8") {
      const slotIndex = stage.stepNumber - 2;
      const artifact = getArtifact(artifacts, stage.stepKey, slotIndex);

      return {
        stepNumber: stage.stepNumber,
        stepKey: stage.stepKey,
        label: stage.label,
        status: artifact?.status ?? "pending",
        startedAt: artifact?.started_at ?? null,
        completedAt: artifact?.completed_at ?? null,
        errorMessage: artifact?.error_message ?? undefined,
        tokenUsage: artifact?.metadata?.tokenUsage
          ? {
              inputTokens: artifact.metadata.tokenUsage.inputTokens ?? 0,
              outputTokens: artifact.metadata.tokenUsage.outputTokens ?? 0,
              totalTokens: artifact.metadata.tokenUsage.totalTokens ?? 0,
            }
          : undefined,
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
        tokenUsage: latestRepair?.metadata?.tokenUsage
          ? {
              inputTokens: latestRepair.metadata.tokenUsage.inputTokens ?? 0,
              outputTokens: latestRepair.metadata.tokenUsage.outputTokens ?? 0,
              totalTokens: latestRepair.metadata.tokenUsage.totalTokens ?? 0,
            }
          : undefined,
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
      tokenUsage: artifact?.metadata?.tokenUsage
        ? {
            inputTokens: artifact.metadata.tokenUsage.inputTokens ?? 0,
            outputTokens: artifact.metadata.tokenUsage.outputTokens ?? 0,
            totalTokens: artifact.metadata.tokenUsage.totalTokens ?? 0,
          }
        : undefined,
    };
  });
}

export default function ManagePitchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const { availableCredits, canAfford, openPaywall, spendCredits, refundCredits } = useCredits();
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
  const [progressNow, setProgressNow] = useState(() => Date.now());
  const isDesktopViewport = viewport === "desktop";

  const isGeneratedLayout = Boolean(preview?.generated_landing_page_code) || Boolean(
    preview?.generated_landing_page_data &&
      typeof preview.generated_landing_page_data === "object" &&
      (preview.generated_landing_page_data as { version?: unknown }).version === "v2",
  );

  const shouldAutogenerate = searchParams.get("generate") === "1";
  const stageRail = generationSnapshot?.stages ?? landingGenerationSteps.map((stage) => ({
    stepNumber: stage.stepNumber,
    stepKey: stage.stepKey,
    label: stage.label,
    status: "pending" as const,
    startedAt: null,
    completedAt: null,
  }));
  const generationStatusLabel = generationSnapshot?.status.replace(/_/g, " ") ?? "idle";
  const visibleStages = useMemo(
    () => stageRail.filter((stage) => stage.status !== "skipped"),
    [stageRail],
  );
  const currentStage = useMemo(() => {
    const runningStage = visibleStages.find((stage) => stage.status === "running");
    if (runningStage) return runningStage;

    if (generationSnapshot?.currentStage) {
      const matchedStage = visibleStages.find((stage) => stage.stepKey === generationSnapshot.currentStage);
      if (matchedStage) return matchedStage;
    }

    return visibleStages.findLast((stage) => stage.status === "completed") ?? visibleStages[0] ?? null;
  }, [generationSnapshot?.currentStage, visibleStages]);
  const failedStage = useMemo(
    () => visibleStages.find((stage) => stage.status === "failed") ?? null,
    [visibleStages],
  );
  const currentStageIndex = currentStage
    ? visibleStages.findIndex((stage) => stage.stepKey === currentStage.stepKey)
    : -1;
  const lastCompletedStage = useMemo(() => {
    if (currentStageIndex <= 0) {
      return visibleStages.findLast((stage) => stage.status === "completed" && stage.stepKey !== currentStage?.stepKey) ?? null;
    }

    return (
      visibleStages
        .slice(0, currentStageIndex)
        .findLast((stage) => stage.status === "completed") ?? null
    );
  }, [currentStage?.stepKey, currentStageIndex, visibleStages]);
  const nextStage = useMemo(() => {
    if (currentStageIndex === -1) {
      return visibleStages.find((stage) => stage.status === "pending") ?? null;
    }

    return visibleStages.slice(currentStageIndex + 1).find((stage) => stage.status !== "completed") ?? null;
  }, [currentStageIndex, visibleStages]);
  const progressSummary = useMemo(() => {
    const totalDurationMs = visibleStages.reduce(
      (sum, stage) => sum + getLandingGenerationStepDurationMs(stage.stepKey),
      0,
    );
    if (!totalDurationMs) {
      return {
        value: 0,
        elapsedMs: 0,
        remainingMs: 0,
        currentStageElapsedMs: 0,
        currentStageDurationMs: 0,
      };
    }

    if (generationSnapshot?.status === "complete") {
      return {
        value: 100,
        elapsedMs: totalDurationMs,
        remainingMs: 0,
        currentStageElapsedMs: currentStage ? getLandingGenerationStepDurationMs(currentStage.stepKey) : 0,
        currentStageDurationMs: currentStage ? getLandingGenerationStepDurationMs(currentStage.stepKey) : 0,
      };
    }

    let elapsedMs = 0;
    let currentStageElapsedMs = 0;
    let currentStageDurationMs = currentStage
      ? getLandingGenerationStepDurationMs(currentStage.stepKey)
      : 0;

    for (const stage of visibleStages) {
      const durationMs = getLandingGenerationStepDurationMs(stage.stepKey);

      if (stage.status === "completed") {
        elapsedMs += durationMs;
        continue;
      }

      if (currentStage && stage.stepKey === currentStage.stepKey) {
        const startedAtMs = stage.startedAt ? new Date(stage.startedAt).getTime() : progressNow;
        currentStageElapsedMs = Math.max(0, Math.min(progressNow - startedAtMs, durationMs));
        elapsedMs += currentStageElapsedMs;
      }

      break;
    }

    const value = Math.min(99, Math.max(6, (elapsedMs / totalDurationMs) * 100));
    return {
      value,
      elapsedMs,
      remainingMs: Math.max(totalDurationMs - elapsedMs, 0),
      currentStageElapsedMs,
      currentStageDurationMs,
    };
  }, [currentStage, generationSnapshot?.status, progressNow, visibleStages]);

  useEffect(() => {
    if (!isGeneratingLandingPage || !currentStage || currentStage.status !== "running") return;

    const interval = window.setInterval(() => {
      setProgressNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentStage, isGeneratingLandingPage]);

  const startLandingPageGeneration = useCallback(async (previewRow: PreviewRow, retryStep?: string) => {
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

    const shouldChargeCredits = !retryStep;
    if (shouldChargeCredits && !canAfford(LANDING_PAGE_CREDIT_COST)) {
      openPaywall({
        actionLabel: "landing page generation",
        requiredCredits: LANDING_PAGE_CREDIT_COST,
      });
      return;
    }

    setCanvasMode("code");
    setIsGeneratingLandingPage(true);
    setGenerationSnapshot(null);

    let charged = false;
    try {
      if (shouldChargeCredits) {
        spendCredits(
          LANDING_PAGE_CREDIT_COST,
          "landing page generation",
          `landing-page-${previewRow.id}-${Date.now()}`,
        );
        charged = true;
      }

      let finished = false;
      let nextRetryStep = retryStep;

      while (!finished) {
        const result = await invokeWithAuth<GenerationSnapshot & { error?: string }>(
          client,
          "generate-landing-page",
          {
            previewId: previewRow.id,
            creativeBrief: previewRow.style_brief,
            retryStep: nextRetryStep,
          },
        );
        nextRetryStep = undefined;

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
      if (charged) {
        refundCredits(
          LANDING_PAGE_CREDIT_COST,
          "landing page generation refund",
          `landing-page-refund-${previewRow.id}-${Date.now()}`,
        );
      }
      toast.error(error instanceof Error ? error.message : "landing page generation failed.");
    } finally {
      setIsGeneratingLandingPage(false);
    }
  }, [canAfford, openPaywall, refundCredits, router, spendCredits, supabase]);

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
          .select("id, step, step_label, slot_index, target_step, status, error_message, started_at, completed_at, output_text, updated_at, metadata")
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

  function downloadGeneratedCode() {
    if (!preview) return;

    const code = (codeDraft || preview.generated_landing_page_code || "").trim();
    if (!code) {
      toast.error("generate the landing page code first.");
      return;
    }

    const fileName = `${preview.slug.split("/").pop() || "landing-page"}.jsx`;
    const blob = new Blob([code], { type: "text/jsx;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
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

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCanvasMode("code")}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full transition",
                    canvasMode === "code"
                      ? "bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_10px_24px_rgba(77,166,255,0.28)]"
                      : "text-[rgba(10,15,26,0.58)] hover:bg-white/80 hover:text-[#0A0F1A]",
                  )}
                  aria-label="Show code"
                  aria-pressed={canvasMode === "code"}
                >
                  <Code2 className="h-5 w-5" strokeWidth={2.1} />
                </button>
                <button
                  type="button"
                  onClick={() => setCanvasMode("preview")}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full transition",
                    canvasMode === "preview"
                      ? "bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_10px_24px_rgba(77,166,255,0.28)]"
                      : "text-[rgba(10,15,26,0.58)] hover:bg-white/80 hover:text-[#0A0F1A]",
                  )}
                  aria-label="Show preview"
                  aria-pressed={canvasMode === "preview"}
                >
                  <Eye className="h-5 w-5" strokeWidth={2.1} />
                </button>
                <button
                  type="button"
                  onClick={downloadGeneratedCode}
                  disabled={!preview || !(codeDraft || preview.generated_landing_page_code)}
                  className={cn(
                    "ml-2 inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition",
                    preview && (codeDraft || preview.generated_landing_page_code)
                      ? "bg-white/72 text-[#0A0F1A] shadow-sm hover:bg-white/88"
                      : "cursor-not-allowed bg-white/40 text-[#0A0F1A]/30",
                  )}
                  aria-label="Download generated code as JSX"
                >
                  <Download className="h-4 w-4" strokeWidth={2.1} />
                  <span>download code</span>
                </button>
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
                                    openai is moving through the page step by step, then stitching everything together once at the end.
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

                          <div className="rounded-[24px] border border-white/70 bg-white/72 p-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="text-xs uppercase tracking-[0.22em] text-[#2B5F95]">credit wallet</p>
                                <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-[#0A0F1A]">
                                  {formatCredits(availableCredits)} credits left
                                </p>
                                <p className="mt-1 text-sm text-[#0A0F1A]/60">
                                  landing page generation costs {formatCredits(LANDING_PAGE_CREDIT_COST)} credits. retries stay free.
                                </p>
                              </div>
                              <PitchButton variant="light" onPress={() => openPaywall()}>
                                add credits
                              </PitchButton>
                            </div>
                          </div>

                          <div className="flex min-h-0 flex-1 flex-col gap-4">
                            <div className="overflow-hidden rounded-[30px] border border-white/70 bg-[radial-gradient(circle_at_top_left,rgba(77,166,255,0.18),transparent_35%),linear-gradient(180deg,rgba(255,255,255,0.95),rgba(245,249,255,0.92))] shadow-[0_20px_60px_rgba(77,166,255,0.12)]">
                              <div className="border-b border-white/70 px-5 py-5 sm:px-6">
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                                  <div className="max-w-2xl">
                                    <p className="text-xs uppercase tracking-[0.28em] text-[#2B5F95]">build status</p>
                                    <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold tracking-[-0.04em] text-[#0A0F1A] sm:text-[2rem]">
                                      {generationSnapshot?.status === "complete"
                                        ? "landing page ready"
                                        : currentStage
                                          ? `${currentStage.label} in progress`
                                          : "preparing the landing page"}
                                    </h2>
                                    <p className="mt-3 text-sm leading-6 text-[#0A0F1A]/68 sm:text-[0.95rem]">
                                      {generationSnapshot?.status === "complete"
                                        ? "the build is finished and the preview is ready to review."
                                        : currentStage
                                          ? "we’re moving through the build step by step."
                                          : "we’re setting up the first step now."}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-3 self-start lg:self-end">
                                    <Chip color={generationSnapshot?.status === "complete" ? "success" : "primary"} variant="flat">
                                      {generationStatusLabel}
                                    </Chip>
                                    {isGeneratingLandingPage ? <Spinner size="sm" color="primary" /> : null}
                                  </div>
                                </div>

                                <div className="mt-6">
                                  <div className="mb-2 flex items-center justify-between gap-3 text-sm text-[#0A0F1A]/65">
                                    <span>{Math.round(progressSummary.value)}% complete</span>
                                    <span>{formatRemainingLabel(progressSummary.remainingMs)}</span>
                                  </div>
                                  <PitchProgressBar
                                    ariaLabel="Landing page generation progress"
                                    value={progressSummary.value}
                                  />
                                  {currentStage ? (
                                    <div className="mt-3 flex items-center justify-between gap-3 text-xs uppercase tracking-[0.2em] text-[#2B5F95]/80">
                                      <span>
                                        current step{" "}
                                        {formatDurationLabel(
                                          getLandingGenerationStepDurationMs(currentStage.stepKey),
                                        )}
                                      </span>
                                      <span>{currentStage.label}</span>
                                    </div>
                                  ) : null}
                                </div>
                              </div>

                              <div className="grid gap-3 px-5 py-5 sm:grid-cols-3 sm:px-6">
                                <div className="rounded-[24px] border border-emerald-200/80 bg-emerald-50/90 p-4">
                                  <p className="text-[11px] uppercase tracking-[0.24em] text-emerald-700">last done</p>
                                  <p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[#0A0F1A]">
                                    {lastCompletedStage?.label ?? "waiting for the first completed step"}
                                  </p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]/60">
                                    {lastCompletedStage
                                      ? "finished successfully."
                                      : "nothing finished yet."}
                                  </p>
                                </div>

                                <div className="rounded-[24px] border border-blue-200/80 bg-blue-50/90 p-4 shadow-[0_16px_36px_rgba(77,166,255,0.14)]">
                                  <p className="text-[11px] uppercase tracking-[0.24em] text-blue-700">right now</p>
                                  <p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[#0A0F1A]">
                                    {failedStage?.label ?? currentStage?.label ?? "starting the build"}
                                  </p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]/60">
                                    {failedStage?.errorMessage
                                      ? "this step hit an error. retry it to continue the build from here."
                                      : generationSnapshot?.status === "complete"
                                      ? "everything is done."
                                      : currentStage
                                        ? "currently running."
                                        : "starting shortly."}
                                  </p>
                                  {failedStage?.errorMessage && preview ? (
                                    <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] border border-rose-200 bg-rose-50 px-3 py-3">
                                      <p className="text-xs leading-5 text-rose-700">{failedStage.errorMessage}</p>
                                      <PitchButton
                                        size="sm"
                                        radius="full"
                                        className="h-8 min-w-[4.75rem]"
                                        isDisabled={isGeneratingLandingPage}
                                        onPress={() => void startLandingPageGeneration(preview, failedStage.stepKey)}
                                      >
                                        retry
                                      </PitchButton>
                                    </div>
                                  ) : null}
                                </div>

                                <div className="rounded-[24px] border border-slate-200/90 bg-white/92 p-4">
                                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">up next</p>
                                  <p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[#0A0F1A]">
                                    {nextStage?.label ?? "final review only"}
                                  </p>
                                  <p className="mt-2 text-sm text-[#0A0F1A]/60">
                                    {nextStage
                                      ? "starts after the current step finishes."
                                      : generationSnapshot?.status === "complete"
                                        ? "nothing else is queued."
                                        : "nothing extra is queued after this."}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] bg-white/72 p-4">
                              <div className="text-sm text-foreground-700">
                                {preview
                                  ? isGeneratedLayout
                                    ? "the preview is using the latest ai-generated layout."
                                    : `${getPitchTemplate(preview.template_id).headingFontLabel} headlines + ${getPitchTemplate(preview.template_id).bodyFontLabel} body copy`
                                  : "build progress"}
                              </div>
                              <div className="flex flex-wrap gap-3">
                                <PitchButton radius="full" variant="light" onPress={deletePreview}>
                                  delete pitch
                                </PitchButton>
                              </div>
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
