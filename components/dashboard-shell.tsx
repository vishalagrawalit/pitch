"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";
import {
  Avatar,
  Chip,
} from "@heroui/react";
import {
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";

import { useAuthSession } from "@/components/auth-session-provider";
import { useCredits } from "@/components/credits-provider";
import { PitchButton } from "@/components/ui/button";
import { PitchGenericLoader } from "@/components/generic-loader";
import { formatCredits } from "@/lib/credits";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/lab", label: "Function Lab", icon: FlaskConical },
  { href: "/dashboard/leads", label: "Find Leads", icon: Search },
  { href: "/dashboard/previews", label: "My Pitches", icon: Sparkles },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function Grain() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-multiply"
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.7), transparent 28%), radial-gradient(circle at 80% 0%, rgba(77,166,255,0.14), transparent 22%), radial-gradient(circle at 50% 80%, rgba(255,255,255,0.8), transparent 30%)",
      }}
    />
  );
}

function GridLayer() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.18]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(10,15,26,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(10,15,26,0.05) 1px, transparent 1px)",
        backgroundSize: "72px 72px",
        maskImage:
          "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.05) 55%, transparent)",
      }}
    />
  );
}

function SkyBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#EAF4FF_0%,#D6EBFF_100%)]" />
      <div
        className="absolute right-[-10%] top-[-10%] h-[38rem] w-[38rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(77,166,255,0.14) 35%, rgba(77,166,255,0) 72%)",
        }}
      />
      <div
        className="absolute left-[-12%] top-[18%] h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0) 75%)",
        }}
      />
      <div
        className="absolute bottom-[-8rem] left-1/2 h-[22rem] w-[85%] -translate-x-1/2 rounded-[999px] blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.32) 40%, rgba(255,255,255,0) 74%)",
        }}
      />
      <GridLayer />
      <Grain />
    </>
  );
}

export function DashboardShell({
  children,
  hideNavigation = false,
  sidebarFooter,
}: {
  children: ReactNode;
  hideNavigation?: boolean;
  sidebarFooter?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const auth = useAuthSession();
  const { availableCredits, openPaywall } = useCredits();
  const [menuOpen, setMenuOpen] = useState(false);
  const email = auth.email ?? "";
  const ready = auth.isAuthenticated || !supabase;

  async function signOut() {
    const client = supabase!;
    if (!client) {
      router.push("/auth");
      return;
    }

    await client.auth.signOut();
    router.push("/auth");
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F7FAFF] p-4 md:p-6">
        <PitchGenericLoader label="opening your workspace" />
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen overflow-hidden bg-[#F7FAFF] text-[#0A0F1A]"
      style={{
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <SkyBackground />
      <aside
        className={cn(
          "fixed bottom-4 left-4 top-4 z-40 flex w-[280px] flex-col overflow-y-auto rounded-[28px] border border-white/60 bg-[rgba(255,255,255,0.5)] p-5 backdrop-blur-2xl transition-transform md:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-[120%]",
          "md:translate-x-0",
        )}
        style={{
          boxShadow:
            "0 20px 70px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
        }}
      >
        <div className="mb-8">
          <Link
            href="/pitch"
            className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.7)] transition-colors hover:text-[rgba(10,15,26,0.95)]"
          >
            Pitch
          </Link>
          {!hideNavigation ? (
            <p className="mt-4 max-w-[14rem] text-[1.35rem] font-semibold leading-[1.05] tracking-[-0.05em] text-[#0A0F1A]">
              turn any website into a winning proposal
            </p>
          ) : null}
        </div>

        {!hideNavigation ? (
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 transition",
                    active
                      ? "bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_14px_30px_rgba(77,166,255,0.22)]"
                      : "text-[rgba(10,15,26,0.65)] hover:bg-white/70 hover:text-[rgba(10,15,26,0.95)]",
                  )}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        {!hideNavigation ? (
          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 p-3 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <Avatar
                  name={email ? email.slice(0, 1).toUpperCase() : "P"}
                  className="bg-[#4DA6FF]/15 text-[#0A0F1A]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0A0F1A]">
                    {email || "Connect Supabase auth"}
                  </p>
                  <p className="text-xs text-[rgba(10,15,26,0.5)]">creator workspace</p>
                </div>
              </div>
              <PitchButton isIconOnly variant="light" onPress={signOut} className="text-[#0A0F1A]">
                <LogOut className="h-4 w-4" />
              </PitchButton>
            </div>
          </div>
        ) : null}

        {sidebarFooter ? <div className="mt-auto pt-4">{sidebarFooter}</div> : null}
      </aside>

      <div className="relative z-10 flex min-h-screen flex-1 flex-col md:pl-[300px]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 pb-3 pt-4 md:px-6">
          <PitchButton
            isIconOnly
            variant="light"
            className="border border-white/60 bg-[rgba(255,255,255,0.55)] backdrop-blur-2xl md:hidden"
            onPress={() => setMenuOpen((open) => !open)}
          >
            <Menu className="h-5 w-5" />
          </PitchButton>
          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              onClick={() => openPaywall()}
              className="rounded-full border border-white/60 bg-[rgba(255,255,255,0.64)] px-4 py-2 text-sm font-semibold tracking-[-0.02em] text-[#0A0F1A] shadow-[0_10px_24px_rgba(148,163,184,0.08)] backdrop-blur-2xl transition hover:bg-white/86"
            >
              {formatCredits(availableCredits)} credits
            </button>
          </div>
        </header>
        <main className="flex-1 px-4 pb-10 md:px-6">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
