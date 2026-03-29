"use client";

import { Card, CardBody, Chip, Code } from "@heroui/react";

import { isSupabaseConfigured } from "@/lib/env";

export function SetupWarning({ title }: { title: string }) {
  if (isSupabaseConfigured()) return null;

  return (
    <Card className="pitch_glass-panel border-amber-300/40 bg-amber-50/70">
      <CardBody className="gap-3">
        <Chip color="warning" variant="flat" className="w-fit">
          setup needed
        </Chip>
        <div>
          <p className="font-semibold text-amber-950">{title}</p>
          <p className="text-sm text-amber-900/80">
            add <Code>NEXT_PUBLIC_SUPABASE_URL</Code> and{" "}
            <Code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</Code> in your local env to activate the
            real data flows.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
