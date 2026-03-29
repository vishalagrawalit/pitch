"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardBody, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, useDisclosure } from "@heroui/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/fields";
import { PublicPreviewRenderer } from "@/components/public-preview-renderer";
import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type PreviewRow = {
  id: string;
  client_name: string;
  original_url: string;
  template_id: string;
  processed_schema: Record<string, unknown> | null;
  generated_landing_page_data: Record<string, unknown> | null;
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

export default function PublicPreviewPage() {
  const params = useParams<{ userPrefix: string; clientSlug: string }>();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [preview, setPreview] = useState<PreviewRow | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      const activeClient = client;
      const slug = `${params.userPrefix}/${params.clientSlug}`;
      const { data, error } = await activeClient
        .from("client_previews")
        .select(
          "id, client_name, original_url, template_id, processed_schema, generated_landing_page_data, brand_colors, user_id",
        )
        .eq("slug", slug)
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      const previewRow = data as PreviewRow | null;
      if (!previewRow) return;

      setPreview(previewRow);

      const [{ error: trackError }, { data: profileData }] = await Promise.all([
        activeClient.functions.invoke("track-visit", {
          body: {
            preview_id: previewRow.id,
            referrer: document.referrer || null,
            session_duration: 0,
          },
        }),
        activeClient
          .from("profiles")
          .select("full_name, business_name, tagline, public_email, website_url, instagram_url, show_branding")
          .eq("user_id", previewRow.user_id)
          .single(),
      ]);

      if (trackError) {
        toast.error(trackError.message);
      }

      setProfile((profileData as ProfileRow | null) ?? null);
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
    onOpenChange();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6">
      <SetupWarning title="Public previews depend on anon Supabase access and real visit tracking." />
      {preview ? <PublicPreviewRenderer preview={preview} profile={profile} onFeedbackPress={onOpen} /> : null}

      <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>leave feedback</ModalHeader>
              <ModalBody className="gap-4">
                <TextField label="your name" value={clientName} onValueChange={setClientName} />
                <TextField label="your email" value={clientEmail} onValueChange={setClientEmail} />
                <TextAreaField
                  label="feedback"
                  value={feedbackText}
                  onValueChange={setFeedbackText}
                  minRows={5}
                />
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  cancel
                </Button>
                <Button
                  color="primary"
                  onPress={async () => {
                    await submitFeedback();
                    onClose();
                  }}
                >
                  send
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {!preview ? (
        <Card className="glass-panel">
          <CardBody>this preview link couldn’t be found yet.</CardBody>
        </Card>
      ) : null}
    </div>
  );
}
