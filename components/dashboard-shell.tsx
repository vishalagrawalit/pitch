"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Chip,
  Spinner,
} from "@heroui/react";
import {
  BarChart3,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/lab", label: "Function Lab", icon: FlaskConical },
  { href: "/dashboard/leads", label: "Find Leads", icon: Search },
  { href: "/dashboard/previews", label: "My Pitches", icon: Sparkles },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [ready, setReady] = useState(!supabase);
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    const client = supabase!;
    if (!client) return;

    let mounted = true;

    async function loadSession() {
      const { data } = await client.auth.getUser();

      if (!data.user) {
        router.replace("/auth");
        return;
      }

      if (mounted) {
        setEmail(data.user.email ?? "");
        setReady(true);
      }
    }

    void loadSession();

    return () => {
      mounted = false;
    };
  }, [router, supabase]);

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
      <div className="flex min-h-screen items-center justify-center">
        <Spinner color="primary" size="lg" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-transparent">
      <aside
        className={cn(
          "glass-panel fixed inset-y-4 left-4 z-40 flex w-[280px] flex-col rounded-[28px] p-5 transition-transform md:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-[120%]",
          "md:sticky md:top-4 md:h-[calc(100vh-2rem)]",
        )}
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-white shadow-lg shadow-primary/25">
            P
          </div>
          <div>
            <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
              Pitch
            </p>
            <p className="text-sm text-foreground-500">proposal command center</p>
          </div>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 transition",
                  active
                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                    : "text-foreground-600 hover:bg-white/70",
                )}
                onClick={() => setMenuOpen(false)}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-primary/95 via-secondary/80 to-warning/70 p-[1px]">
            <div className="rounded-[calc(1.5rem-1px)] bg-black/80 p-4 text-white">
              <Chip size="sm" className="mb-3 bg-white/10 text-white" variant="flat">
                live backend
              </Chip>
              <p className="font-semibold">real data only</p>
              <p className="mt-1 text-sm text-white/70">
                every screen is wired for Supabase tables and edge functions, not demo fixtures.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-white/70 p-3">
            <div className="flex items-center gap-3">
              <Avatar
                name={email ? email.slice(0, 1).toUpperCase() : "P"}
                className="bg-primary/15 text-primary"
              />
              <div>
                <p className="text-sm font-semibold">{email || "Connect Supabase auth"}</p>
                <p className="text-xs text-foreground-500">creator workspace</p>
              </div>
            </div>
            <Button isIconOnly variant="light" onPress={signOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col md:pl-[320px]">
        <header className="sticky top-0 z-30 px-4 pb-3 pt-4 md:px-8">
          <div className="glass-panel flex items-center justify-between rounded-[24px] px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">pitch</p>
              <h1 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                turn any website into a winning proposal
              </h1>
            </div>
            <Button
              isIconOnly
              variant="light"
              className="md:hidden"
              onPress={() => setMenuOpen((open) => !open)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </header>
        <main className="flex-1 px-4 pb-10 md:px-8">{children}</main>
      </div>
    </div>
  );
}
