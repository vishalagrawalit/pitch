"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Tab, Tabs } from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { PitchButton } from "@/components/ui/button";
import { PitchTextField } from "@/components/ui/fields";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

const authQuotes = [
  {
    quote: "Design is not just what it looks like and feels like. Design is how it works.",
    author: "Steve Jobs",
    role: "Apple",
  },
  {
    quote: "If it doesn't sell, it isn't creative.",
    author: "David Ogilvy",
    role: "Ogilvy",
  },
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

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const requestedMode = searchParams.get("mode");
  const mode: AuthMode = requestedMode === "signup" ? "signup" : "signin";
  const redirectTo = searchParams.get("redirectTo") || "/dashboard";

  function getAuthHref(nextMode: AuthMode) {
    const params = new URLSearchParams();
    params.set("mode", nextMode);
    if (redirectTo) {
      params.set("redirectTo", redirectTo);
    }

    return `/auth?${params.toString()}`;
  }

  function handleSubmit() {
    if (!supabase) {
      toast.error("add your Supabase env values first.");
      return;
    }

    const client = supabase;

    startTransition(async () => {
      if (mode === "signin") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(error.message);
          return;
        }

        toast.success("you’re in.");
        router.push(redirectTo);
        return;
      }

      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data.user) {
        await client.from("profiles").upsert({
          user_id: data.user.id,
          full_name: fullName,
        } as never);
      }

      toast.success("account created. check your inbox if email confirmation is on.");
      router.push(redirectTo);
    });
  }

  return (
    <main
      className="min-h-screen overflow-hidden bg-[#F7FAFF] text-[#0A0F1A]"
      style={{
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div className="grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative overflow-hidden px-6 pb-10 pt-6 sm:px-10 lg:px-14 lg:pb-12 lg:pt-8">
          <SkyBackground />

          <div className="relative z-10 mx-auto flex min-h-full max-w-[760px] flex-col">
            <header className="flex items-center justify-between py-4">
              <Link
                href="/pitch"
                className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.7)] transition-colors hover:text-[rgba(10,15,26,0.95)]"
              >
                Pitch
              </Link>
              <div className="hidden items-center gap-6 text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.56)] md:flex">
                <Link href="/pitch" className="transition-colors hover:text-[rgba(10,15,26,0.95)]">
                  home
                </Link>
                <Link
                  href={getAuthHref("signin")}
                  className="transition-colors hover:text-[rgba(10,15,26,0.95)]"
                >
                  sign in
                </Link>
              </div>
            </header>

            <div className="flex flex-1 flex-col justify-center py-8 lg:py-10">
              <div className="max-w-2xl">
                <h1 className="max-w-[11ch] text-[2.9rem] font-[260] leading-[0.92] tracking-[-0.06em] text-[#0A0F1A] sm:text-[4.1rem] lg:text-[5rem]">
                  step into the same proposal flow.
                </h1>
              </div>

              <div className="mt-8 grid gap-4 sm:mt-10 lg:grid-cols-2">
                {authQuotes.map((item, index) => (
                  <motion.div
                    key={item.quote}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.08 }}
                    className="rounded-[1.75rem] border border-white/60 bg-[rgba(255,255,255,0.42)] p-5 backdrop-blur-2xl"
                    style={{
                      boxShadow:
                        "0 18px 60px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.72)",
                    }}
                  >
                    <p className="text-[1rem] leading-7 tracking-[-0.02em] text-[rgba(10,15,26,0.86)] sm:text-[1.08rem]">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="mt-4 text-[0.68rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.46)]">
                      {item.author} · {item.role}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="flex min-h-screen items-center bg-white px-6 py-10 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-[540px]">
            <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.42)]">
                    {mode === "signin" ? "sign in" : "sign up"}
                  </p>
                  <h2 className="mt-3 text-4xl font-[260] leading-none tracking-[-0.05em] text-[#0A0F1A] sm:text-5xl">
                    {mode === "signin" ? "welcome back" : "create your workspace"}
                  </h2>
                </div>
                <div className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[0.68rem] uppercase tracking-[0.28em] text-slate-500">
                  secure access
                </div>
              </div>

              <p className="text-sm leading-7 text-[rgba(10,15,26,0.58)]">
                {mode === "signin"
                  ? "jump back in and keep shaping proposals."
                  : "start your account and begin building proposal flows."}
              </p>

              <SetupWarning title="Supabase auth is required for sign in and sign up." />

              <Tabs
                selectedKey={mode}
                onSelectionChange={(key) => router.replace(getAuthHref(key as AuthMode))}
                radius="full"
                color="primary"
                variant="bordered"
                fullWidth
                className="mt-6"
                classNames={{
                  tabList: "border border-slate-200 bg-slate-50 p-1",
                  cursor: "bg-[#4DA6FF]",
                  tab: "h-11 data-[hover=true]:opacity-100",
                  tabContent: "text-slate-700 group-data-[selected=true]:text-slate-950",
                }}
              >
                <Tab key="signin" title="Sign In" />
                <Tab key="signup" title="Sign Up" />
              </Tabs>

              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="mt-6 space-y-4"
                >
                  {mode === "signup" ? (
                    <PitchTextField
                      label="full name"
                      aria-label="full name"
                      placeholder="enter your full name"
                      value={fullName}
                      onValueChange={setFullName}
                      classNames={{ inputWrapper: "bg-white" }}
                    />
                  ) : null}

                  <PitchTextField
                    type="email"
                    label="email"
                    aria-label="email"
                    placeholder="enter your email"
                    value={email}
                    onValueChange={setEmail}
                    classNames={{ inputWrapper: "bg-white" }}
                  />

                  <PitchTextField
                    type="password"
                    label="password"
                    aria-label="password"
                    placeholder="enter your password"
                    value={password}
                    onValueChange={setPassword}
                    classNames={{ inputWrapper: "bg-white" }}
                  />
                </motion.div>
              </AnimatePresence>

              <PitchButton
                color="primary"
                radius="full"
                size="lg"
                isLoading={isPending}
                onPress={handleSubmit}
                className="mt-6 h-12 w-full bg-[#4DA6FF] text-slate-950"
              >
                {mode === "signin" ? "sign in" : "create account"}
              </PitchButton>

              <p className="mt-6 text-sm leading-7 text-[rgba(10,15,26,0.54)]">
                {mode === "signin"
                  ? "need a new account? switch to sign up and you’ll stay in the same flow."
                  : "already have an account? switch to sign in and pick up where you left off."}
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
