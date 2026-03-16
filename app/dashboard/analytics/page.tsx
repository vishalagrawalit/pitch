"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Card, CardBody } from "@heroui/react";
import { toast } from "sonner";

import { DevicesChart, ViewsChart } from "@/components/analytics-charts";
import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const DynamicViewsChart = dynamic(
  () => Promise.resolve(ViewsChart),
  { ssr: false },
);
const DynamicDevicesChart = dynamic(
  () => Promise.resolve(DevicesChart),
  { ssr: false },
);

type VisitRow = {
  visited_at: string;
  device_type: string | null;
  city: string | null;
  country: string | null;
  referrer: string | null;
};

export default function AnalyticsPage() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [visits, setVisits] = useState<VisitRow[]>([]);

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    async function load() {
      const { data, error } = await client
        .from("preview_visits")
        .select("visited_at, device_type, city, country, referrer")
        .order("visited_at", { ascending: true });

      if (error) {
        toast.error(error.message);
        return;
      }

      setVisits((data as VisitRow[]) ?? []);
    }

    void load();
  }, [supabase]);

  const visitsByDay = visits.reduce<Record<string, number>>((acc, visit) => {
    const day = new Date(visit.visited_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    acc[day] = (acc[day] ?? 0) + 1;
    return acc;
  }, {});

  const lineData = Object.entries(visitsByDay).map(([date, views]) => ({ date, views }));
  const deviceCounts = ["desktop", "tablet", "mobile"].map((device) => ({
    name: device,
    value: visits.filter((visit) => visit.device_type === device).length,
  }));

  return (
    <div className="space-y-6">
      <SetupWarning title="Analytics reads directly from the real `preview_visits` table." />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-6">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">views over time</p>
              <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
                watch proposal momentum build
              </h1>
            </div>
            <div className="h-80">
              <DynamicViewsChart data={lineData} />
            </div>
          </CardBody>
        </Card>

        <Card className="glass-panel rounded-[32px]">
          <CardBody className="gap-4 p-6">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">devices</p>
              <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                who’s viewing where
              </h2>
            </div>
            <div className="h-80">
              <DynamicDevicesChart data={deviceCounts} />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
