import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { getServerAuthSnapshot } from "@/lib/auth/server";

import "./globals.css";

export const metadata: Metadata = {
  title: "Pitch",
  description: "Turn any website into a winning proposal.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialAuthSnapshot = await getServerAuthSnapshot();

  return (
    <html lang="en">
      <body className="font-[family-name:var(--font-manrope)] antialiased">
        <Providers initialAuthSnapshot={initialAuthSnapshot}>{children}</Providers>
      </body>
    </html>
  );
}
