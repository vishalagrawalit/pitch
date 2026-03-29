"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

import { PitchGenericLoader } from "@/components/generic-loader";

export default function LegacyPreviewRedirectPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();

  useEffect(() => {
    const [userPrefix, ...rest] = params.slug.split("/");
    const clientSlug = rest.join("/");

    if (!userPrefix || !clientSlug) {
      router.replace("/");
      return;
    }

    router.replace(`/${userPrefix}/${clientSlug}`);
  }, [params.slug, router]);

  return (
    <main className="min-h-screen bg-[#F7FAFF] p-4 md:p-6">
      <PitchGenericLoader label="opening your preview" />
    </main>
  );
}
