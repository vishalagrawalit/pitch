"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardBody, Select, SelectItem, Tab, Tabs } from "@heroui/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/fields";
import { SetupWarning } from "@/components/setup-warning";
import { getPitchTemplate, pitchTemplates } from "@/lib/pitch-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getBaseUrl } from "@/lib/utils";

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

export default function ManagePitchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [jsonDraft, setJsonDraft] = useState("{}");
  const [viewport, setViewport] = useState("desktop");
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
    const activeClient = client;

    startTransition(async () => {
      let parsed: Record<string, unknown> | null = null;

      try {
        parsed = jsonDraft ? (JSON.parse(jsonDraft) as Record<string, unknown>) : null;
      } catch {
        toast.error("content json needs to be valid.");
        return;
      }

      const { error } = await activeClient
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
    <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
      <div className="space-y-6">
        <SetupWarning title="Manage mode updates the real `client_previews` and `client_feedback` tables." />
        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-5">
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">preview</p>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
              {preview?.client_name || "loading pitch"}
            </h1>
            <Tabs selectedKey={viewport} onSelectionChange={(key) => setViewport(String(key))} variant="underlined">
              <Tab key="desktop" title="Desktop" />
              <Tab key="tablet" title="Tablet" />
              <Tab key="mobile" title="Mobile" />
            </Tabs>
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
            {preview ? (
              <div className="rounded-[24px] bg-white/65 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-foreground-400">fonts</p>
                <p className="mt-2 text-sm text-foreground-700">
                  {isGeneratedLayout
                    ? "this preview is using the ai-generated layout data. the old template selector is only kept as a fallback for older previews."
                    : `${getPitchTemplate(preview.template_id).headingFontLabel} headlines + ${getPitchTemplate(preview.template_id).bodyFontLabel} body copy`}
                </p>
              </div>
            ) : null}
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
            <Button color="primary" radius="full" isLoading={isPending} onPress={saveUpdates}>
              save changes
            </Button>
            <Button radius="full" variant="light" onPress={deletePreview}>
              delete pitch
            </Button>
          </CardBody>
        </Card>

        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-5">
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">feedback</p>
            {feedback.map((item) => (
              <div key={item.id} className="rounded-[24px] bg-white/65 p-4">
                <p className="text-sm text-foreground-700">{item.feedback_text}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.25em] text-foreground-400">
                  {item.client_name || "anonymous client"}
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">live preview</p>
                <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                  see exactly what the client sees
                </h2>
              </div>
              <TextField readOnly value={preview ? `${getBaseUrl()}/${preview.slug}` : ""} />
            </div>
            <div
              className="overflow-hidden rounded-[28px] border border-white/60 bg-white/70"
              style={{
                width: viewport === "desktop" ? "100%" : viewport === "tablet" ? "820px" : "390px",
                maxWidth: "100%",
                marginInline: "auto",
              }}
            >
              {preview ? (
                <iframe src={`/${preview.slug}`} title={preview.client_name} className="h-[720px] w-full border-0" />
              ) : null}
            </div>
          </CardBody>
        </Card>

        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-5">
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">quick edit</p>
            <TextAreaField
              minRows={16}
              value={jsonDraft}
              onValueChange={setJsonDraft}
              placeholder="processed content json"
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
