"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Chip, Spinner } from "@heroui/react";
import { toast } from "sonner";

import { MetricCard } from "@/components/metric-card";
import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/utils";

type PreviewRow = {
  id: string;
  client_name: string;
  original_url: string;
  status: "draft" | "sent" | "feedback_received";
  created_at: string;
  slug: string;
};

type VisitRow = {
  session_duration: number | null;
};

export default function DashboardPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [previews, setPreviews] = useState<PreviewRow[]>([]);
  const [stats, setStats] = useState({
    totalPitches: 0,
    totalViews: 0,
    feedback: 0,
    sessionDuration: "0m",
  });

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      setLoading(true);

      const [{ data: previewData, error: previewError }, { data: visitData }, { data: feedbackData }] =
        await Promise.all([
          client
            .from("client_previews")
            .select("id, client_name, original_url, status, created_at, slug")
            .order("created_at", { ascending: false })
            .limit(6),
          client.from("preview_visits").select("session_duration"),
          client.from("client_feedback").select("id"),
        ]);

      if (previewError) {
        toast.error(previewError.message);
        setLoading(false);
        return;
      }

      const visits = (visitData as VisitRow[] | null) ?? [];
      const feedback = (feedbackData as { id: string }[] | null) ?? [];
      const previews = (previewData as PreviewRow[] | null) ?? [];
      const totalDuration = visits.reduce((sum, visit) => sum + (visit.session_duration ?? 0), 0);
      const avgDuration = visits.length ? Math.round(totalDuration / visits.length) : 0;

      setPreviews(previews);
      setStats({
        totalPitches: previews.length,
        totalViews: visits.length,
        feedback: feedback.length,
        sessionDuration: formatDuration(avgDuration),
      });
      setLoading(false);
    }

    void load();
  }, [supabase]);

  return (
    <div className="space-y-6">
      <SetupWarning title="Connect Supabase to load your live dashboard numbers." />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Pitches" value={stats.totalPitches} helper="all previews in your workspace" />
        <MetricCard label="Total Views" value={stats.totalViews} helper="all tracked public visits" />
        <MetricCard label="Feedback Received" value={stats.feedback} helper="client comments waiting on you" />
        <MetricCard label="Avg Session Duration" value={stats.sessionDuration} helper="how long prospects stick around" />
      </section>

      <section className="glass-panel rounded-[30px] p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">recent pitches</p>
            <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
              the latest proposal previews in your pipeline
            </h2>
          </div>
          <Button as={Link} href="/dashboard/new" color="primary" radius="full">
            new pitch
          </Button>
        </div>

        {loading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Spinner color="primary" />
          </div>
        ) : previews.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {previews.map((preview) => (
              <Card key={preview.id} className="border border-white/60 bg-white/65">
                <div className="h-32 bg-[linear-gradient(135deg,_rgba(124,58,237,0.9),_rgba(249,115,22,0.7))]" />
                <CardBody className="gap-3">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{preview.client_name}</p>
                    <Chip size="sm" color="secondary" variant="flat">
                      {preview.status}
                    </Chip>
                  </div>
                  <p className="text-sm text-foreground-600">{preview.original_url}</p>
                  <div className="flex gap-2">
                    <Button as={Link} href={`/manage/${preview.id}`} size="sm" color="primary" variant="flat">
                      open
                    </Button>
                    <Button as={Link} href={`/${preview.slug}`} size="sm" variant="light">
                      view
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border border-dashed border-foreground-200 bg-white/55">
            <CardBody className="gap-2 p-8 text-center text-foreground-600">
              <p className="text-lg font-semibold">no pitches yet</p>
              <p>create your first one from a live website and it’ll show up here.</p>
            </CardBody>
          </Card>
        )}
      </section>
    </div>
  );
}
