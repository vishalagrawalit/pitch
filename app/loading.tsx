"use client";

import { PitchGenericLoader } from "@/components/generic-loader";

export default function Loading() {
  return (
    <main className="min-h-screen bg-[#F7FAFF] p-4 md:p-6">
      <PitchGenericLoader label="getting everything ready" />
    </main>
  );
}
