"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Chip,
  Divider,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";
import { Menu, MessageSquareQuote, Monitor, Smartphone, TabletSmartphone, X } from "lucide-react";
import { toast } from "sonner";

import { PitchButton } from "@/components/ui/button";
import { PitchGenericLoader } from "@/components/generic-loader";
import { PitchTextAreaField, PitchTextField } from "@/components/ui/fields";
import { PublicPreviewRenderer } from "@/components/public-preview-renderer";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type PreviewRow = {
  id: string;
  client_name: string;
  original_url: string;
  template_id: string;
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
  generated_landing_page_code: string | null;
  brand_colors: string[] | null;
  user_id: string;
};

type ProfileRow = {
  full_name: string | null;
  business_name: string | null;
  tagline: string | null;
  public_email: string | null;
  website_url: string | null;
  instagram_url: string | null;
  show_branding: boolean;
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

function formatFeedbackTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return formatDistanceToNow(date, { addSuffix: true });
}

function PublicPreviewShell({
  children,
  sidebarFooter,
}: {
  children: React.ReactNode;
  sidebarFooter?: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div
      className="relative flex min-h-screen overflow-hidden bg-[#F7FAFF] text-[#0A0F1A]"
      style={{
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#EAF4FF_0%,#D6EBFF_100%)]" />
      <div
        className="absolute right-[-10%] top-[-10%] h-[38rem] w-[38rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(77,166,255,0.14) 35%, rgba(77,166,255,0) 72%)",
        }}
      />
      <div
        className="absolute left-[-12%] top-[18%] h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0) 75%)",
        }}
      />
      <div
        className="absolute bottom-[-8rem] left-1/2 h-[22rem] w-[85%] -translate-x-1/2 rounded-[999px] blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.32) 40%, rgba(255,255,255,0) 74%)",
        }}
      />

      <button
        type="button"
        onClick={() => setIsSidebarOpen((current) => !current)}
        className="fixed left-4 top-4 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-[rgba(255,255,255,0.78)] text-[#0A0F1A] shadow-[0_14px_32px_rgba(77,166,255,0.12)] backdrop-blur-2xl transition hover:bg-white md:hidden"
        aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={isSidebarOpen}
      >
        {isSidebarOpen ? <X className="h-5 w-5" strokeWidth={2.2} /> : <Menu className="h-5 w-5" strokeWidth={2.2} />}
      </button>

      <button
        type="button"
        onClick={() => setIsSidebarOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-[#0A0F1A]/28 backdrop-blur-[2px] transition md:hidden",
          isSidebarOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
        aria-label="Close sidebar overlay"
      />

      <aside
        className={cn(
          "fixed bottom-4 left-4 top-4 z-40 flex w-[280px] flex-col overflow-y-auto rounded-[28px] border border-white/60 bg-[rgba(255,255,255,0.5)] p-5 backdrop-blur-2xl transition-transform duration-300",
          isSidebarOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)]",
          "md:translate-x-0",
        )}
        style={{
          boxShadow:
            "0 20px 70px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
        }}
      >
        <div className="mb-8">
          <Link
            href="/pitch"
            onClick={() => setIsSidebarOpen(false)}
            className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.7)] transition-colors hover:text-[rgba(10,15,26,0.95)]"
          >
            Pitch
          </Link>
        </div>

        {sidebarFooter ? <div className="mt-auto pt-4">{sidebarFooter}</div> : null}
      </aside>

      <div className="relative z-10 flex min-h-screen flex-1 flex-col md:pl-[300px]">
        <main className="flex-1 px-4 pb-10 pt-20 md:px-6 md:pt-4">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function PublicPreviewPage() {
  const params = useParams<{ userPrefix: string; clientSlug: string }>();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const lastLoadedSlugRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [feedbackText, setFeedbackText] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [viewport, setViewport] = useState<keyof typeof viewportWidths>("desktop");
  const isEmbed = searchParams.get("embed") === "1";
  const isDesktopViewport = viewport === "desktop";

  useEffect(() => {
    if (!isEmbed || typeof document === "undefined") {
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflowX = html.style.overflowX;
    const previousHtmlScrollbarGutter = html.style.scrollbarGutter;
    const previousHtmlWidth = html.style.width;
    const previousBodyOverflowX = body.style.overflowX;
    const previousBodyWidth = body.style.width;
    const previousBodyMaxWidth = body.style.maxWidth;

    html.style.overflowX = "hidden";
    html.style.scrollbarGutter = "stable";
    html.style.width = "100%";
    body.style.overflowX = "hidden";
    body.style.width = "100%";
    body.style.maxWidth = "100%";

    return () => {
      html.style.overflowX = previousHtmlOverflowX;
      html.style.scrollbarGutter = previousHtmlScrollbarGutter;
      html.style.width = previousHtmlWidth;
      body.style.overflowX = previousBodyOverflowX;
      body.style.width = previousBodyWidth;
      body.style.maxWidth = previousBodyMaxWidth;
    };
  }, [isEmbed]);

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      setIsLoading(true);
      const activeClient = client;
      const slug = `${params.userPrefix}/${params.clientSlug}`;
      if (lastLoadedSlugRef.current === slug) {
        setIsLoading(false);
        return;
      }

      lastLoadedSlugRef.current = slug;
      const { data, error } = await activeClient
        .from("client_previews")
        .select(
          "id, client_name, original_url, template_id, processed_schema, generated_landing_page_data, generated_landing_page_code, brand_colors, user_id",
        )
        .eq("slug", slug)
        .single();

      if (error) {
        toast.error(error.message);
        setIsLoading(false);
        return;
      }

      const previewRow = data as PreviewRow | null;
      if (!previewRow) {
        setIsLoading(false);
        return;
      }

      setPreview(previewRow);

      const visitSessionKey = `pitch:tracked-visit:${previewRow.id}`;
      const shouldTrackVisit =
        typeof window !== "undefined" && window.sessionStorage.getItem(visitSessionKey) !== "1";

      const [{ error: trackError }, { data: profileData }, { data: feedbackData, error: feedbackLoadError }] = await Promise.all([
        shouldTrackVisit
          ? activeClient.functions.invoke("track-visit", {
              body: {
                preview_id: previewRow.id,
                referrer: document.referrer || null,
                session_duration: 0,
              },
            })
          : Promise.resolve({ error: null, data: null }),
        activeClient
          .from("profiles")
          .select("full_name, business_name, tagline, public_email, website_url, instagram_url, show_branding")
          .eq("user_id", previewRow.user_id)
          .single(),
        activeClient
          .from("client_feedback")
          .select("id, feedback_text, client_name, created_at")
          .eq("preview_id", previewRow.id)
          .order("created_at", { ascending: true }),
      ]);

      if (!trackError && shouldTrackVisit && typeof window !== "undefined") {
        window.sessionStorage.setItem(visitSessionKey, "1");
      }
      if (feedbackLoadError) {
        toast.error(feedbackLoadError.message);
      }

      setProfile((profileData as ProfileRow | null) ?? null);
      setFeedback((feedbackData as FeedbackRow[] | null) ?? []);
      setIsLoading(false);
    }

    void load();
  }, [params.clientSlug, params.userPrefix, supabase]);

  async function submitFeedback() {
    const client = supabase!;
    if (!client || !preview) return;
    const activeClient = client;

    const { error } = await activeClient.from("client_feedback").insert({
      preview_id: preview.id,
      feedback_text: feedbackText,
      client_name: clientName,
      client_email: clientEmail,
    } as never);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("feedback sent.");
    setFeedbackText("");
    setClientName("");
    setClientEmail("");
    setFeedback((current) => [
      ...current,
      {
        id: `local-${Date.now()}`,
        feedback_text: feedbackText,
        client_name: clientName || null,
        created_at: new Date().toISOString(),
      },
    ]);
    onOpenChange();
  }

  function handleOpenFeedbackModal() {
    onOpen();
  }

  return (
    <>
      {isEmbed ? (
        <div className="min-h-screen w-full max-w-full overflow-x-hidden overflow-y-hidden bg-transparent">
          {preview ? (
            <div className="min-h-screen w-full max-w-full overflow-x-hidden rounded-[34px]">
              <PublicPreviewRenderer
                preview={preview}
                profile={profile}
                onFeedbackPress={handleOpenFeedbackModal}
                showFloatingFeedback={false}
              />
            </div>
          ) : isLoading ? (
            <PitchGenericLoader label="building this preview for you" className="m-4" />
          ) : null}
        </div>
      ) : (
        <PublicPreviewShell
          sidebarFooter={
            <div className="-mx-5 -mb-5 mt-auto px-5 pb-6 pt-9">
              {feedback.length > 0 ? (
                <div className="mb-4 max-h-[16rem] space-y-3 overflow-y-auto pr-1">
                  {feedback.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[22px] border border-white/55 bg-white/76 px-3 py-3 text-[#0A0F1A] shadow-[0_10px_24px_rgba(148,163,184,0.08)] backdrop-blur-xl"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2 text-[0.6rem] uppercase tracking-[0.18em] text-[#0A0F1A]/40">
                        <span>{item.client_name || "anonymous"}</span>
                        <span>{formatFeedbackTime(item.created_at)}</span>
                      </div>
                      <p className="text-sm leading-6 text-[#0A0F1A]/86">{item.feedback_text}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="rounded-[28px] border border-white/10 bg-[#2f2f31] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <p className="mb-3 text-[0.7rem] uppercase tracking-[0.28em] text-white/45">
                  preview feedback
                </p>
                <p className="text-sm leading-6 text-white/72">
                  want changes to the landing page? send feedback from here and we’ll keep it attached to this preview.
                </p>
                <PitchButton
                  color="primary"
                  className="mt-4 w-full"
                  startContent={<MessageSquareQuote className="h-4 w-4" />}
                  onClick={handleOpenFeedbackModal}
                >
                  leave feedback
                </PitchButton>
              </div>
            </div>
          }
        >
          <div className="min-h-[calc(100vh-7rem)]">
            <div className="pitch_glass-panel overflow-hidden rounded-[32px] border border-white/60">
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

                <div className="w-7" aria-hidden />
              </div>

              <div className="min-h-[calc(100vh-12rem)] bg-[linear-gradient(180deg,rgba(232,243,255,0.62),rgba(214,235,255,0.48))]">
                {isLoading ? (
                  <div className="p-4">
                    <PitchGenericLoader label="pulling in the saved layout and styling" />
                  </div>
                ) : null}

                {preview ? (
                  <div
                    className={cn(
                      "relative h-full pb-0",
                      isDesktopViewport ? "px-0 pt-0" : "px-3 pt-3 md:px-4 md:pt-4",
                    )}
                  >
                    <div
                      className={cn(
                        "h-full overflow-hidden border border-white/70 bg-[linear-gradient(180deg,rgba(232,243,255,0.9),rgba(214,235,255,0.72))] shadow-[0_18px_70px_rgba(58,30,102,0.08)]",
                        isDesktopViewport
                          ? "mx-0 min-h-[calc(100vh-12rem)] rounded-none border-x-0 border-b-0"
                          : "mx-auto rounded-[34px]",
                      )}
                      style={{
                        width: isDesktopViewport ? "100%" : viewportWidths[viewport],
                        maxWidth: "100%",
                      }}
                    >
                      <iframe
                        src={`/${params.userPrefix}/${params.clientSlug}?embed=1`}
                        title={preview.client_name}
                        className={cn(
                          "block h-full min-h-[560px] w-full border-0 bg-white",
                          isDesktopViewport ? "rounded-none" : "rounded-[34px]",
                        )}
                        scrolling="yes"
                      />
                    </div>
                  </div>
                ) : null}

                {!isLoading && !preview ? (
                  <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
                    <Chip variant="flat" className="bg-amber-100 text-amber-800">
                      preview missing
                    </Chip>
                    <div className="space-y-2">
                      <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold text-slate-950">
                        this preview link isn’t ready yet
                      </h2>
                      <p className="max-w-2xl text-sm leading-7 text-slate-600">
                        the page couldn’t find a saved preview for this link. if this is your project, head back to the dashboard and open the pitch from there.
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </PublicPreviewShell>
      )}

      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        backdrop="blur"
        classNames={{
          wrapper: "z-[200]",
          backdrop: "z-[190] bg-slate-950/40",
        }}
      >
        <ModalContent className="border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
          {(onClose) => (
            <>
              <ModalHeader className="bg-white">leave feedback</ModalHeader>
              <ModalBody className="gap-4">
                <p className="text-sm leading-6 text-slate-600">
                  send a quick note and we’ll keep it attached to this preview.
                </p>
                <Divider />
                <PitchTextField label="your name" value={clientName} onValueChange={setClientName} />
                <PitchTextField label="your email" value={clientEmail} onValueChange={setClientEmail} />
                <PitchTextAreaField
                  label="feedback"
                  value={feedbackText}
                  onValueChange={setFeedbackText}
                  minRows={5}
                />
              </ModalBody>
              <ModalFooter className="bg-white">
                <PitchButton variant="light" onPress={onClose}>
                  cancel
                </PitchButton>
                <PitchButton
                  color="primary"
                  onPress={async () => {
                    await submitFeedback();
                    onClose();
                  }}
                >
                  send
                </PitchButton>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
