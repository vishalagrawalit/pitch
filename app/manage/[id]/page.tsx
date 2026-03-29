"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardBody, Chip, Select, SelectItem } from "@heroui/react";
import {
  Code2,
  Download,
  Monitor,
  MessageSquareQuote,
  SendHorizontal,
  Settings2,
  Smartphone,
  TabletSmartphone,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/fields";
import { getPitchTemplate, pitchTemplates } from "@/lib/pitch-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn, getBaseUrl } from "@/lib/utils";

type PreviewRow = {
  id: string;
  client_name: string;
  slug: string;
  template_id: string;
  status: "draft" | "sent" | "feedback_received";
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
};

type FeedbackRow = {
  id: string;
  feedback_text: string;
  client_name: string | null;
  created_at: string;
};

const viewportWidths = {
  desktop: "calc(100% - 3rem)",
  tablet: "820px",
  mobile: "390px",
} as const;

const viewportOptions = [
  { key: "desktop", label: "desktop", icon: Monitor },
  { key: "tablet", label: "tablet", icon: TabletSmartphone },
  { key: "mobile", label: "mobile", icon: Smartphone },
] as const;

export default function ManagePitchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [jsonDraft, setJsonDraft] = useState("{}");
  const [viewport, setViewport] = useState<keyof typeof viewportWidths>("desktop");
  const [canvasMode, setCanvasMode] = useState<"code" | "preview">("preview");
  const [designPrompt, setDesignPrompt] = useState("");
  const [inspectorTab, setInspectorTab] = useState<"settings" | "feedback">("settings");
  const [isPending, startTransition] = useTransition();

  const isGeneratedLayout =
    preview?.generated_landing_page_data &&
    typeof preview.generated_landing_page_data === "object" &&
    (preview.generated_landing_page_data as { version?: unknown }).version === "v2";

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      const [{ data: previewData, error: previewError }, { data: feedbackData, error: feedbackError }] =
        await Promise.all([
          client
            .from("client_previews")
            .select(
              "id, client_name, slug, template_id, status, processed_schema, generated_landing_page_data",
            )
            .eq("id", params.id)
            .single(),
          client
            .from("client_feedback")
            .select("id, feedback_text, client_name, created_at")
            .eq("preview_id", params.id)
            .order("created_at", { ascending: false }),
        ]);

      if (previewError) {
        toast.error(previewError.message);
        return;
      }

      if (feedbackError) {
        toast.error(feedbackError.message);
        return;
      }

      const previewRow = previewData as PreviewRow | null;
      const feedbackRows = (feedbackData as FeedbackRow[] | null) ?? [];

      if (!previewRow) return;

      setPreview(previewRow);
      setFeedback(feedbackRows);
      setJsonDraft(
        JSON.stringify(
          previewRow.generated_landing_page_data ?? previewRow.processed_schema ?? {},
          null,
          2,
        ),
      );
    }

    void load();
  }, [params.id, supabase]);

  function saveUpdates() {
    const client = supabase!;
    if (!client || !preview) return;

    startTransition(async () => {
      let parsed: Record<string, unknown> | null = null;

      try {
        parsed = jsonDraft ? (JSON.parse(jsonDraft) as Record<string, unknown>) : null;
      } catch {
        toast.error("content json needs to be valid.");
        return;
      }

      const { error } = await client
        .from("client_previews")
        .update({
          template_id: preview.template_id,
          status: preview.status,
          processed_schema: parsed,
          generated_landing_page_data: parsed,
        } as never)
        .eq("id", preview.id);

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

  return (
    <DashboardShell
      hideNavigation
      sidebarFooter={
        <div className="-mx-5 -mb-5 mt-auto px-5 pb-6 pt-9">
          <div className="flex items-end gap-2 rounded-[28px] border border-white/10 bg-[#2f2f31] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <TextAreaField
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

            <Button
              isIconOnly
              className="mb-1 h-12 w-12 min-w-12 shrink-0 self-end border-0 bg-white text-[#0A0F1A] shadow-none"
              onPress={() => {
                setCanvasMode("code");
                setInspectorTab("settings");
                toast.success(
                  designPrompt.trim()
                    ? "design prompt captured. you’re in code mode now."
                    : "jumped into code mode so you can make changes.",
                );
              }}
            >
              <SendHorizontal className="h-4 w-4" strokeWidth={2.4} />
            </Button>
          </div>
        </div>
      }
    >
      <div className="min-h-[calc(100vh-7rem)]">
        <Card className="glass-panel overflow-hidden rounded-[32px] border-white/60">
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

                <div className="relative h-full px-3 pb-0 pt-3 md:px-4 md:pt-4">
                  <div
                    className="mx-auto h-full overflow-hidden rounded-[34px] border border-white/70 bg-[linear-gradient(180deg,rgba(232,243,255,0.9),rgba(214,235,255,0.72))] shadow-[0_18px_70px_rgba(58,30,102,0.08)]"
                    style={{
                      width: viewportWidths[viewport],
                      maxWidth: "100%",
                    }}
                  >
                    {canvasMode === "preview" ? (
                      <iframe
                        src={preview ? `/${preview.slug}?embed=1` : "about:blank"}
                        title={preview?.client_name ?? "preview"}
                        className="block h-full min-h-[560px] w-full rounded-[34px] border-0 bg-white"
                        scrolling="yes"
                      />
                    ) : (
                      <div className="grid h-full min-h-[560px] gap-0 bg-[linear-gradient(180deg,rgba(248,250,255,0.96),rgba(239,244,255,0.92))] md:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="border-r border-white/60 p-6">
                          <div className="mb-4 flex items-center gap-3">
                            <Code2 className="h-5 w-5 text-[#0A0F1A]/65" />
                            <p className="text-sm font-medium text-[#0A0F1A]/65">
                              streamed landing page data
                            </p>
                          </div>
                          <TextAreaField
                            minRows={28}
                            value={jsonDraft}
                            onValueChange={setJsonDraft}
                            placeholder="processed content json"
                          />
                        </div>

                        <div className="space-y-4 border-t border-white/60 bg-white/55 p-5 md:border-l md:border-t-0">
                          <Tabs
                            selectedKey={inspectorTab}
                            onSelectionChange={(key) =>
                              setInspectorTab(String(key) as "settings" | "feedback")
                            }
                            variant="underlined"
                            classNames={{ tabList: "gap-5 overflow-x-auto" }}
                          >
                            <Tab
                              key="settings"
                              title={
                                <div className="flex items-center gap-2">
                                  <Settings2 className="h-4 w-4" />
                                  <span>settings</span>
                                </div>
                              }
                            />
                            <Tab
                              key="feedback"
                              title={
                                <div className="flex items-center gap-2">
                                  <MessageSquareQuote className="h-4 w-4" />
                                  <span>feedback</span>
                                </div>
                              }
                            />
                          </Tabs>

                          {inspectorTab === "settings" ? (
                            <div className="space-y-4">
                              <Select
                                label={isGeneratedLayout ? "legacy fallback shell" : "design direction"}
                                selectedKeys={preview ? [preview.template_id] : []}
                                isDisabled={Boolean(isGeneratedLayout)}
                                onSelectionChange={(keys) => {
                                  const value = Array.from(keys)[0];
                                  if (!value || !preview) return;
                                  setPreview({ ...preview, template_id: String(value) });
                                }}
                              >
                                {pitchTemplates.map((template) => (
                                  <SelectItem key={template.id}>{template.name}</SelectItem>
                                ))}
                              </Select>

                              <Select
                                label="status"
                                selectedKeys={preview ? [preview.status] : []}
                                onSelectionChange={(keys) => {
                                  const value = Array.from(keys)[0];
                                  if (!value || !preview) return;
                                  setPreview({ ...preview, status: value as PreviewRow["status"] });
                                }}
                              >
                                {["draft", "sent", "feedback_received"].map((status) => (
                                  <SelectItem key={status}>{status}</SelectItem>
                                ))}
                              </Select>

                              {preview ? (
                                <div className="rounded-[24px] bg-white/70 p-4">
                                  <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">fonts</p>
                                  <p className="mt-2 text-sm text-foreground-700">
                                    {isGeneratedLayout
                                      ? "this preview is using the ai-generated layout data. the old template selector is only kept as a fallback for older previews."
                                      : `${getPitchTemplate(preview.template_id).headingFontLabel} headlines + ${getPitchTemplate(preview.template_id).bodyFontLabel} body copy`}
                                  </p>
                                </div>
                              ) : null}

                              <div className="flex flex-col gap-3">
                                <Button
                                  color="primary"
                                  radius="full"
                                  isLoading={isPending}
                                  onPress={saveUpdates}
                                >
                                  save changes
                                </Button>
                                <Button radius="full" variant="light" onPress={deletePreview}>
                                  delete pitch
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">feedback</p>
                                <Chip variant="flat">{feedback.length} notes</Chip>
                              </div>
                              {feedback.length > 0 ? (
                                feedback.map((item) => (
                                  <div key={item.id} className="rounded-[22px] bg-white/72 p-4">
                                    <p className="text-sm text-foreground-700">{item.feedback_text}</p>
                                    <p className="mt-2 text-xs uppercase tracking-[0.22em] text-foreground-400">
                                      {item.client_name || "anonymous client"}
                                    </p>
                                  </div>
                                ))
                              ) : (
                                <div className="rounded-[22px] bg-white/72 p-4 text-sm text-foreground-600">
                                  no feedback yet. once someone leaves a note from the preview, it’ll show up here.
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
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
