"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HeroUIProvider } from "@heroui/react";
import { Toaster } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthSessionProvider } from "@/components/auth-session-provider";
import { CreditsProvider } from "@/components/credits-provider";
import type { AuthSnapshot } from "@/lib/auth/shared";

export function Providers({
  children,
  initialAuthSnapshot,
}: {
  children: React.ReactNode;
  initialAuthSnapshot: AuthSnapshot;
}) {
  const router = useRouter();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider initialAuthSnapshot={initialAuthSnapshot}>
        <HeroUIProvider navigate={router.push}>
          <CreditsProvider>
            {children}
            <Toaster richColors position="top-right" />
          </CreditsProvider>
        </HeroUIProvider>
      </AuthSessionProvider>
    </QueryClientProvider>
  );
}
