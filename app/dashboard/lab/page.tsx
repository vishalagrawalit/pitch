"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Card,
  CardBody,
  Tab,
  Tabs,
} from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchLargeTextAreaField, PitchTextAreaField, PitchTextField } from "@/components/ui/fields";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth, readFunctionError } from "@/lib/supabase/invoke";

export default function FunctionLabPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [tab, setTab] = useState("scrape");
  const [isPending, startTransition] = useTransition();
  const [url, setUrl] = useState("https://example.com");
  const [scrapeJson, setScrapeJson] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [brandColors, setBrandColors] = useState("#7c3aed, #f97316");
  const [processJson, setProcessJson] = useState("");

  function runScrape() {
    const client = supabase;
    if (!client) {
      toast.error("add your Supabase env values first.");
      return;
    }

    startTransition(async () => {
      try {
        const { data, error } = await invokeWithAuth(client, "firecrawl-scrape", {
          url,
          options: {
            formats: ["markdown", "html"],
            onlyMainContent: true,
          },
        });

        if (error) {
          const details = await readFunctionError(error);
          setScrapeJson(details);
          toast.error("scrape failed. details are in the response box.");
          return;
        }

        const scrapePayload = (data as { markdown?: string } | null) ?? null;
        const formatted = JSON.stringify(scrapePayload, null, 2);
        setScrapeJson(formatted);
        setCustomInput(scrapePayload?.markdown ?? "");
        toast.success("scrape complete.");
      } catch (error) {
        const details = await readFunctionError(error);
        setScrapeJson(details);
        toast.error("scrape failed. details are in the response box.");
      }
    });
  }

  function runProcessing() {
    const client = supabase;
    if (!client) {
      toast.error("add your Supabase env values first.");
      return;
    }

    startTransition(async () => {
      let parsedScrape: unknown = undefined;

      if (scrapeJson.trim()) {
        try {
          parsedScrape = JSON.parse(scrapeJson);
        } catch {
          toast.error("scrape json needs to be valid before sending it to ai.");
          return;
        }
      }

      try {
        const { data, error } = await invokeWithAuth(client, "process-content", {
          scrapedContent: parsedScrape,
          customInput,
          brandColors: brandColors
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        });

        if (error) {
          const details = await readFunctionError(error);
          setProcessJson(details);
          toast.error("ai processing failed. details are in the response box.");
          return;
        }

        setProcessJson(JSON.stringify(data, null, 2));
        toast.success("ai processing complete.");
      } catch (error) {
        const details = await readFunctionError(error);
        setProcessJson(details);
        toast.error("ai processing failed. details are in the response box.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="Function Lab hits your real `firecrawl-scrape` and `process-content` edge functions." />

      <Card className="pitch_glass-panel min-h-[calc(100vh-12rem)] rounded-[32px]">
        <CardBody className="flex h-full min-h-[calc(100vh-12rem)] flex-col gap-6 p-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">function lab</p>
            <h1 className="mt-2 text-3xl font-semibold">
              test scrape and ai processing with custom input
            </h1>
          </div>

          <Tabs
            selectedKey={tab}
            onSelectionChange={(key) => setTab(String(key))}
            color="primary"
            variant="underlined"
          >
            <Tab key="scrape" title="Scrape URL" />
            <Tab key="process" title="AI Process" />
          </Tabs>

          {tab === "scrape" ? (
            <div className="flex min-h-0 flex-1 flex-col gap-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-end">
                <PitchTextField
                  label="website url"
                  value={url}
                  onValueChange={setUrl}
                  className="flex-1"
                />
                <PitchButton color="primary" radius="full" isLoading={isPending} onPress={runScrape} className="md:self-end">
                  run scrape
                </PitchButton>
              </div>
              <PitchLargeTextAreaField
                label="scrape response"
                value={scrapeJson}
                onValueChange={setScrapeJson}
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
              <PitchTextField
                label="brand colors"
                description="comma-separated hex values"
                value={brandColors}
                onValueChange={setBrandColors}
              />
              <PitchTextAreaField
                label="custom input"
                description="paste raw markdown or edited website copy here"
                minRows={10}
                value={customInput}
                onValueChange={setCustomInput}
                classNames={{
                  input: "whitespace-pre-wrap break-all font-mono text-sm",
                }}
              />
              <PitchTextAreaField
                label="scraped content json"
                description="optional: paste the scrape output if you want richer ai context"
                minRows={12}
                value={scrapeJson}
                onValueChange={setScrapeJson}
                classNames={{
                  input: "whitespace-pre-wrap break-all font-mono text-sm",
                }}
              />
              <PitchButton color="primary" radius="full" isLoading={isPending} onPress={runProcessing}>
                run ai processing
              </PitchButton>
              <PitchLargeTextAreaField
                label="ai response"
                value={processJson}
                onValueChange={setProcessJson}
              />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
