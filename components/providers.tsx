"use client";

import { HeroUIProvider } from "@heroui/react";
import { Toaster } from "sonner";
import { useRouter } from "next/navigation";

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  return (
    <HeroUIProvider navigate={router.push}>
      {children}
      <Toaster richColors position="top-right" />
    </HeroUIProvider>
  );
}
