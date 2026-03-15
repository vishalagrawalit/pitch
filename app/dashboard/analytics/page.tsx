"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardBody } from "@heroui/react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={lineData}>
                    <defs>
                      <linearGradient id="views" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.8} />
                        <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="views" stroke="#7c3aed" fill="url(#views)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : null}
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
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={deviceCounts} dataKey="value" nameKey="name" innerRadius={65} outerRadius={95}>
                      {deviceCounts.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={
                            {
                              desktop: "#7c3aed",
                              tablet: "#f97316",
                              mobile: "#14b8a6",
                            }[entry.name] ?? "#a78bfa"
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
