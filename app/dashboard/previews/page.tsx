"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Chip, Input } from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { getPitchTemplate } from "@/lib/pitch-data";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type PreviewRow = {
  id: string;
  client_name: string;
  original_url: string;
  template_id: string;
  status: string;
  slug: string;
  created_at: string;
};

export default function PreviewsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [search, setSearch] = useState("");
  const [previews, setPreviews] = useState<PreviewRow[]>([]);

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      const { data, error } = await client
        .from("client_previews")
        .select("id, client_name, original_url, template_id, status, slug, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        toast.error(error.message);
        return;
      }

      setPreviews((data as PreviewRow[]) ?? []);
    }

    void load();
  }, [supabase]);

  const filtered = previews.filter((preview) =>
    `${preview.client_name} ${preview.original_url}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <SetupWarning title="Pitch rows load from the real `client_previews` table." />
      <Card className="glass-panel rounded-[32px]">
        <CardBody className="gap-6 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">my pitches</p>
              <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
                every proposal preview in one place
              </h1>
            </div>
            <Input
              value={search}
              onValueChange={setSearch}
              placeholder="search by company or website"
              className="max-w-md"
              variant="bordered"
              radius="lg"
            />
          </div>

          <div className="space-y-4">
            {filtered.map((preview) => (
              <div
                key={preview.id}
                className="grid gap-4 rounded-[28px] border border-white/60 bg-white/65 p-5 md:grid-cols-[120px_1fr_auto]"
              >
                <div className="h-24 rounded-[20px] bg-[linear-gradient(135deg,_rgba(124,58,237,0.85),_rgba(249,115,22,0.65))]" />
                <div>
                  <p className="font-semibold">{preview.client_name}</p>
                  <p className="text-sm text-foreground-600">{preview.original_url}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip size="sm" variant="flat">
                      {getPitchTemplate(preview.template_id).name}
                    </Chip>
                    <Chip size="sm" color="secondary" variant="flat">
                      {preview.status}
                    </Chip>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Button as={Link} href={`/${preview.slug}`} size="sm" variant="light">
                    view
                  </Button>
                  <Button as={Link} href={`/manage/${preview.id}`} size="sm" color="primary" variant="flat">
                    manage
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
