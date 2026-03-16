"use client";

import { Suspense, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardBody, Input, Progress } from "@heroui/react";
import { toast } from "sonner";

import { PitchTemplateCard } from "@/components/pitch-template-card";
import { SetupWarning } from "@/components/setup-warning";
import { pitchTemplates } from "@/lib/pitch-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth } from "@/lib/supabase/invoke";
import { slugify } from "@/lib/utils";

function NewPitchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [step, setStep] = useState(1);
  const leadId = searchParams.get("leadId");
  const [company, setCompany] = useState(searchParams.get("company") ?? "");
  const [website, setWebsite] = useState(searchParams.get("website") ?? "");
  const [selectedTemplate, setSelectedTemplate] = useState<(typeof pitchTemplates)[number]["id"]>(
    "modern-professional",
  );
  const [scrapedContent, setScrapedContent] = useState<Record<string, unknown> | null>(null);
  const [processedSchema, setProcessedSchema] = useState<Record<string, unknown> | null>(null);
  const [brandColors, setBrandColors] = useState<string[]>(["#7c3aed", "#f97316"]);
  const [isPending, startTransition] = useTransition();

  async function runScan() {
    const client = supabase!;
    if (!client) {
      toast.error("add Supabase env values first.");
      return;
    }

    setStep(2);

    const activeClient = client;

    startTransition(async () => {
      const scrapeResult = await invokeWithAuth(activeClient, "firecrawl-scrape", {
        url: website,
        options: { formats: ["markdown", "html"] },
      });

      if (scrapeResult.error) {
        toast.error(scrapeResult.error.message);
        return;
      }

      const scrapePayload = (scrapeResult.data as Record<string, unknown> | null) ?? null;
      setScrapedContent(scrapePayload);

      const processResult = await invokeWithAuth(activeClient, "process-content", {
        scrapedContent: scrapePayload,
        brandColors,
      });

      if (processResult.error) {
        toast.error(processResult.error.message);
        return;
      }

      const processPayload =
        (processResult.data as {
          schema?: Record<string, unknown> | null;
          brandColors?: string[];
          recommendedTemplate?: (typeof pitchTemplates)[number]["id"];
        } | null) ?? null;

      setProcessedSchema(processPayload?.schema ?? (processPayload as Record<string, unknown> | null) ?? null);
      if (Array.isArray(processPayload?.brandColors)) {
        setBrandColors(processPayload.brandColors);
      }
      if (processPayload?.recommendedTemplate) {
        setSelectedTemplate(processPayload.recommendedTemplate);
      }

      setStep(3);
    });
  }

  async function savePitch() {
    const client = supabase!;
    if (!client) return;

    const activeClient = client;

    startTransition(async () => {
      const { data: authData } = await activeClient.auth.getUser();
      if (!authData.user) {
        toast.error("sign in first.");
        return;
      }

      const prefix =
        authData.user.user_metadata?.full_name?.toLowerCase().split(" ").join("-") ||
        authData.user.email?.split("@")[0] ||
        "creator";
      const slug = `${slugify(prefix)}/${slugify(company)}`;

      const { data, error } = await activeClient
        .from("client_previews")
        .insert({
          user_id: authData.user.id,
          slug,
          client_name: company,
          original_url: website,
          template_id: selectedTemplate,
          scraped_content: scrapedContent,
          processed_schema: processedSchema,
          brand_colors: brandColors,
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

      toast.success("pitch created.");

      if (leadId) {
        await activeClient
          .from("leads")
          .update({
            status: "pitched",
            preview_id: insertedPreview.id,
          } as never)
          .eq("id", leadId);
      }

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
                build a proposal from a live website
              </h1>
            </div>
            <div className="min-w-48">
              <Progress value={(step / 3) * 100} color="primary" aria-label="progress" />
            </div>
          </div>

          {step === 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="company name" value={company} onValueChange={setCompany} variant="bordered" radius="lg" />
              <Input label="website url" value={website} onValueChange={setWebsite} variant="bordered" radius="lg" />
              <div className="md:col-span-2">
                <Button color="primary" radius="full" onPress={runScan}>
                  continue to scan
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4 rounded-[28px] bg-white/60 p-6">
              <p className="text-sm uppercase tracking-[0.35em] text-foreground-500">scanning</p>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                connecting → extracting → processing
              </h2>
              <p className="text-foreground-600">
                we’re pulling the site content, running structure analysis, and preparing the
                template recommendation.
              </p>
              <Progress isIndeterminate color="secondary" aria-label="scanning" />
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">template</p>
                <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                  pick the presentation style
                </h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pitchTemplates.map((template) => (
                  <PitchTemplateCard
                    key={template.id}
                    active={selectedTemplate === template.id}
                    recommended={selectedTemplate === template.id}
                    name={template.name}
                    description={template.description}
                    audience={template.audience}
                    onPress={() => setSelectedTemplate(template.id)}
                  />
                ))}
              </div>
              <Button color="primary" radius="full" isLoading={isPending} onPress={savePitch}>
                save pitch
              </Button>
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
