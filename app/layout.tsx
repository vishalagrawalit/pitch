import type { Metadata } from "next";

import { Providers } from "@/components/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "Pitch",
  description: "Turn any website into a winning proposal.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-[family-name:var(--font-manrope)] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
