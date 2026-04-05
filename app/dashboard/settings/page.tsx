"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardBody, Chip, Switch } from "@heroui/react";
import { toast } from "sonner";

import { useCredits } from "@/components/credits-provider";
import { EmailConnectionCard } from "@/components/email-connection-card";
import { PitchGenericLoader } from "@/components/generic-loader";
import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchTextField } from "@/components/ui/fields";
import { useEmailConnections } from "@/hooks/useEmailConnections";
import { getBrowserSessionUser } from "@/lib/auth/client";
import {
  CREATIVE_BRIEF_CREDIT_COST,
  LANDING_PAGE_CREDIT_COST,
  formatCredits,
  formatUsd,
  getRechargeQuote,
} from "@/lib/credits";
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
  const { availableCredits, ledger, openPaywall } = useCredits();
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
      const user = await getBrowserSessionUser(activeClient);
      if (!user) {
        setIsProfileLoading(false);
        return;
      }

      const { data, error } = await activeClient
        .from("profiles")
        .select(
          "id, full_name, business_name, tagline, website_url, linkedin_url, twitter_url, instagram_url, public_email, show_branding",
        )
        .eq("user_id", user.id)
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
  const starterTopUp = getRechargeQuote(20);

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

          <Card className="rounded-[28px] border border-white/60 bg-[linear-gradient(135deg,rgba(255,255,255,0.9),rgba(234,244,255,0.88))]">
            <CardBody className="gap-5 p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">manage credits</p>
                    <h2 className="mt-2 text-2xl font-semibold">
                      keep your generation wallet stocked
                    </h2>
                  </div>
                  <p className="max-w-2xl text-sm text-foreground-600">
                    creative brief generation uses {formatCredits(CREATIVE_BRIEF_CREDIT_COST)} credits and landing page generation uses {formatCredits(LANDING_PAGE_CREDIT_COST)} credits.
                  </p>
                </div>

                <Chip color="primary" variant="flat">
                  {formatCredits(availableCredits)} credits available
                </Chip>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl bg-white/70 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">quick top-up</p>
                  <p className="mt-2 text-xl font-semibold text-foreground-800">
                    {formatUsd(starterTopUp.totalChargeUsd)}
                  </p>
                  <p className="mt-2 text-sm text-foreground-600">
                    adds {formatCredits(starterTopUp.totalCredits)} credits including {formatCredits(starterTopUp.bonusCredits)} bonus.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/70 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">tax on recharge</p>
                  <p className="mt-2 text-xl font-semibold text-foreground-800">18%</p>
                  <p className="mt-2 text-sm text-foreground-600">
                    applied on every top-up before final checkout.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/70 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-foreground-500">reward ladder</p>
                  <p className="mt-2 text-xl font-semibold text-foreground-800">+500 credits</p>
                  <p className="mt-2 text-sm text-foreground-600">
                    every full $10 step starting at $20 adds another bonus block.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <PitchButton onPress={() => openPaywall()}>
                  add credits
                </PitchButton>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-foreground-400">recent wallet activity</p>
                </div>
                {ledger.length > 0 ? (
                  <div className="space-y-3">
                    {ledger.slice(0, 5).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-col gap-2 rounded-2xl border border-white/60 bg-white/68 p-4 md:flex-row md:items-center md:justify-between"
                      >
                        <div>
                          <p className="font-medium text-foreground-800">{entry.description}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-foreground-500">
                            {new Intl.DateTimeFormat(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            }).format(new Date(entry.createdAt))}
                          </p>
                        </div>
                        <div className="text-sm font-semibold text-foreground-800">
                          {entry.creditsDelta > 0 ? "+" : ""}
                          {formatCredits(entry.creditsDelta)} credits
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-foreground-200 bg-white/50 p-5 text-sm text-foreground-600">
                    no credit activity yet. use add credits to simulate your first recharge.
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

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
