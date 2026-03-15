"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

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

  return null;
}
