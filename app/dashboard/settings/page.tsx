"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Button, Card, CardBody, Input, Switch } from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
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
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      const { data: authData } = await client.auth.getUser();
      if (!authData.user) return;

      const { data, error } = await client
        .from("profiles")
        .select(
          "id, full_name, business_name, tagline, website_url, linkedin_url, twitter_url, instagram_url, public_email, show_branding",
        )
        .eq("user_id", authData.user.id)
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      setProfile(data as ProfileRow);
    }

    void load();
  }, [supabase]);

  function updateField(field: keyof ProfileRow, value: string | boolean) {
    setProfile((current) => (current ? { ...current, [field]: value } : current));
  }

  function save() {
    const client = supabase!;
    if (!client || !profile) return;
    const activeClient = client;

    startTransition(async () => {
      const { error } = await activeClient.from("profiles").update(profile as never).eq("id", profile.id);
      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("settings saved.");
    });
  }

  return (
    <div className="space-y-6">
      <SetupWarning title="Settings writes straight into your real `profiles` table and Supabase storage later." />

      <Card className="glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">creator profile</p>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
              shape how your studio appears on every pitch
            </h1>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input label="full name" value={profile?.full_name ?? ""} onValueChange={(value) => updateField("full_name", value)} />
            <Input label="business name" value={profile?.business_name ?? ""} onValueChange={(value) => updateField("business_name", value)} />
            <Input label="tagline" value={profile?.tagline ?? ""} onValueChange={(value) => updateField("tagline", value)} className="md:col-span-2" />
            <Input label="public email" value={profile?.public_email ?? ""} onValueChange={(value) => updateField("public_email", value)} />
            <Input label="website" value={profile?.website_url ?? ""} onValueChange={(value) => updateField("website_url", value)} />
            <Input label="linkedin" value={profile?.linkedin_url ?? ""} onValueChange={(value) => updateField("linkedin_url", value)} />
            <Input label="twitter" value={profile?.twitter_url ?? ""} onValueChange={(value) => updateField("twitter_url", value)} />
            <Input label="instagram" value={profile?.instagram_url ?? ""} onValueChange={(value) => updateField("instagram_url", value)} />
          </div>

          <Switch isSelected={profile?.show_branding ?? true} onValueChange={(value) => updateField("show_branding", value)}>
            show creator section on pitch pages
          </Switch>

          <div className="rounded-[28px] border border-dashed border-foreground-200 bg-white/50 p-5">
            <p className="font-semibold">email integrations</p>
            <p className="mt-2 text-sm text-foreground-600">
              gmail oauth will connect through Supabase edge functions. outlook stays marked as
              coming soon for now.
            </p>
          </div>

          <Button color="primary" radius="full" isLoading={isPending} onPress={save}>
            save settings
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
