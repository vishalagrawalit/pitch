"use client";

import Link from "next/link";
import { PitchButton } from "@/components/ui/button";

export function SiteNavbar() {
  return (
    <header className="sticky top-3 z-40 px-4 md:px-6">
      <div className="mx-auto flex max-w-5xl items-center justify-between rounded-full border border-white/85 bg-white/78 px-3 py-2 shadow-[0_14px_40px_rgba(148,163,184,0.12)] backdrop-blur-2xl md:px-5">
        <Link href="/pitch" className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-sm uppercase tracking-[0.28em] text-slate-950">
            p
          </div>
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-instrument-serif)] text-xl leading-none tracking-[-0.05em] text-slate-950 md:text-[2rem]">
              Pitch
            </p>
            <p className="hidden text-[10px] uppercase tracking-[0.24em] text-slate-500 md:block">
              proposal engine in the clouds
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-10 md:flex">
          <Link href="#how-it-works" className="text-xs uppercase tracking-[0.24em] text-slate-700 transition-colors hover:text-slate-950">
            flow
          </Link>
          <Link href="#showcase" className="text-xs uppercase tracking-[0.24em] text-slate-700 transition-colors hover:text-slate-950">
            live proposals
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex">
            <PitchButton as={Link} href="/auth" variant="light" radius="full" className="px-3 text-slate-800">
              sign in
            </PitchButton>
          </div>
          <PitchButton
            as={Link}
            href="/auth"
            radius="full"
            className="h-10 border border-sky-200/80 bg-sky-400/18 px-4 text-sm text-slate-950 sm:px-6"
          >
            start pitching
          </PitchButton>
        </div>
      </div>
    </header>
  );
}
