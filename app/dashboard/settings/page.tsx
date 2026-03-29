"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody, Switch } from "@heroui/react";
import { toast } from "sonner";

import { EmailConnectionCard } from "@/components/email-connection-card";
import { PitchGenericLoader } from "@/components/generic-loader";
import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchTextField } from "@/components/ui/fields";
import { useEmailConnections } from "@/hooks/useEmailConnections";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type ProfileRow = {
  id: string;
  full_name: string | null;
  business_name: string | null;
  tagline: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  public_email: string | null;
  show_branding: boolean;
};

export default function SettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const oauthProcessedRef = useRef(false);
  const {
    isLoading: isEmailLoading,
    isConnecting,
    getActiveConnection,
    getGoogleOAuthUrl,
    handleOAuthCallback,
    disconnectEmail,
    sendTestEmail,
  } = useEmailConnections();

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    async function load() {
      setIsProfileLoading(true);
      const activeClient = client!;
      const { data: authData } = await activeClient.auth.getUser();
      if (!authData.user) {
        setIsProfileLoading(false);
        return;
      }

      const { data, error } = await activeClient
        .from("profiles")
        .select(
          "id, full_name, business_name, tagline, website_url, linkedin_url, twitter_url, instagram_url, public_email, show_branding",
        )
        .eq("user_id", authData.user.id)
        .single();

      if (error) {
        toast.error(error.message);
        setIsProfileLoading(false);
        return;
      }

      setProfile(data as ProfileRow);
      setIsProfileLoading(false);
    }

    void load();
  }, [supabase]);

  useEffect(() => {
    const oauthProvider = searchParams.get("oauth");
    const code = searchParams.get("code");

    if (oauthProvider !== "gmail" || !code || oauthProcessedRef.current) {
      return;
    }

    oauthProcessedRef.current = true;
    router.replace("/dashboard/settings");

    void handleOAuthCallback("gmail", code);
  }, [handleOAuthCallback, router, searchParams]);

  function updateField(field: keyof ProfileRow, value: string | boolean) {
    setProfile((current) => (current ? { ...current, [field]: value } : current));
  }

  async function connectGmail() {
    const url = await getGoogleOAuthUrl();
    if (url) {
      window.location.href = url;
    }
  }

  async function handleDisconnect(connectionId: string) {
    await disconnectEmail(connectionId);
  }

  async function handleSendTest(connectionId: string) {
    await sendTestEmail(connectionId);
  }

  function save() {
    const client = supabase;
    if (!client || !profile) return;

    startTransition(async () => {
      const { error } = await client.from("profiles").update(profile as never).eq("id", profile.id);
      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("settings saved.");
    });
  }

  const isPageLoading = isProfileLoading || isEmailLoading;

  return (
    <div className="space-y-6">
      <SetupWarning title="Supabase auth is required here, and gmail sending also needs Google OAuth secrets set in Supabase edge functions." />

      <Card className="pitch_glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-6">
          {isPageLoading ? (
            <PitchGenericLoader label="loading your settings" compact />
          ) : (
            <>
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">creator profile</p>
            <h1 className="mt-2 text-3xl font-semibold">
              shape how your studio appears on every pitch
            </h1>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <PitchTextField
              label="full name"
              value={profile?.full_name ?? ""}
              onValueChange={(value) => updateField("full_name", value)}
            />
            <PitchTextField
              label="business name"
              value={profile?.business_name ?? ""}
              onValueChange={(value) => updateField("business_name", value)}
            />
            <PitchTextField
              label="tagline"
              value={profile?.tagline ?? ""}
              onValueChange={(value) => updateField("tagline", value)}
              className="md:col-span-2"
            />
            <PitchTextField
              label="public email"
              value={profile?.public_email ?? ""}
              onValueChange={(value) => updateField("public_email", value)}
            />
            <PitchTextField
              label="website"
              value={profile?.website_url ?? ""}
              onValueChange={(value) => updateField("website_url", value)}
            />
            <PitchTextField
              label="linkedin"
              value={profile?.linkedin_url ?? ""}
              onValueChange={(value) => updateField("linkedin_url", value)}
            />
            <PitchTextField
              label="twitter"
              value={profile?.twitter_url ?? ""}
              onValueChange={(value) => updateField("twitter_url", value)}
            />
            <PitchTextField
              label="instagram"
              value={profile?.instagram_url ?? ""}
              onValueChange={(value) => updateField("instagram_url", value)}
            />
          </div>

          <Switch
            isSelected={profile?.show_branding ?? true}
            onValueChange={(value) => updateField("show_branding", value)}
          >
            show creator section on pitch pages
          </Switch>

          <EmailConnectionCard
            connection={getActiveConnection() ?? null}
            isLoading={isEmailLoading}
            isConnecting={isConnecting}
            onConnect={connectGmail}
            onDisconnect={handleDisconnect}
            onSendTest={handleSendTest}
          />

          <PitchButton color="primary" radius="full" isLoading={isPending} onPress={save}>
            save settings
          </PitchButton>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
