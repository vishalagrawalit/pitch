"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

import { PitchButton } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const steps = [
  {
    number: "01",
    title: "scan",
    description:
      "Drop in a prospect website and let Pitch read the structure, intent, and conversion gaps.",
  },
  {
    number: "02",
    title: "ai rebuilds",
    description:
      "Pitch reframes the narrative, rewrites the message, and turns the redesign into a sales asset.",
  },
  {
    number: "03",
    title: "share & close",
    description:
      "Send a premium proposal link, track engagement, and move the deal forward with clarity.",
  },
];

const liveProposals = [
  {
    title: "northstar.studio",
    eyebrow: "creative agency",
    summary:
      "homepage rebuild with a clearer offer, sharper CTA framing, and proposal-ready storytelling.",
    image:
      "linear-gradient(135deg,#111827_0%,#1f2937_45%,#374151_100%)",
  },
  {
    title: "atelierbrand.co",
    eyebrow: "brand studio",
    summary:
      "positioning cleanup and visual direction before the proposal goes live to the client.",
    image:
      "linear-gradient(135deg,#f2f5ff_0%,#c9d8ff_48%,#96b8ff_100%)",
  },
  {
    title: "lumedigital.io",
    eyebrow: "growth partner",
    summary:
      "rewritten landing story with conversion-focused sections and a product-style proposal flow.",
    image:
      "linear-gradient(135deg,#0f172a_0%,#153a74_48%,#4da6ff_100%)",
  },
  {
    title: "havencreative.ai",
    eyebrow: "ai consultancy",
    summary:
      "faster structure pass, brighter design system, and a stronger closing section for outreach.",
    image:
      "linear-gradient(135deg,#efe2d2_0%,#f6e9d9_42%,#d6b895_100%)",
  },
];

const metrics = [
  {
    label: "total pitches",
    value: 128,
    suffix: "",
    detail: "built and saved inside the workspace",
  },
  {
    label: "total views",
    value: 942,
    suffix: "",
    detail: "tracked across live proposal links",
  },
  {
    label: "feedback received",
    value: 64,
    suffix: "",
    detail: "notes and reactions captured from prospects",
  },
  {
    label: "avg session time",
    value: 18,
    suffix: "m",
    detail: "average time spent inside a proposal",
  },
];

const topUsers = ["zendesk", "uber", "microsoft", "elevenlabs", "hubspot"];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(media.matches);

    onChange();
    media.addEventListener("change", onChange);

    return () => media.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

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

type MagneticLinkProps = {
  children: ReactNode;
  className?: string;
  href?: string;
};

function MagneticLink({
  children,
  className = "",
  href = "#contact",
}: MagneticLinkProps) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 180, damping: 16, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 180, damping: 16, mass: 0.35 });

  function onMove(event: MouseEvent<HTMLAnchorElement>) {
    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    const px = event.clientX - (rect.left + rect.width / 2);
    const py = event.clientY - (rect.top + rect.height / 2);
    x.set(px * 0.14);
    y.set(py * 0.14);
  }

  function onLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: springX, y: springY }}
      className={`group inline-flex items-center gap-3 text-[0.72rem] font-medium uppercase tracking-[0.28em] text-[rgba(10,15,26,0.7)] ${className}`}
    >
      <span>{children}</span>
      <span className="relative block h-px w-16 overflow-hidden bg-[rgba(10,15,26,0.12)]">
        <span className="absolute inset-y-0 left-0 w-full origin-left scale-x-0 bg-[#4DA6FF] transition-transform duration-500 group-hover:scale-x-100" />
      </span>
      <span className="transition-transform duration-500 group-hover:translate-x-1">
        →
      </span>
    </motion.a>
  );
}

function SoftCursor() {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(false);
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const x = useSpring(mouseX, { stiffness: 220, damping: 24, mass: 0.4 });
  const y = useSpring(mouseY, { stiffness: 220, damping: 24, mass: 0.4 });

  useEffect(() => {
    if (reduced) return;

    const move = (event: globalThis.MouseEvent) => {
      mouseX.set(event.clientX);
      mouseY.set(event.clientY);

      const target =
        event.target instanceof HTMLElement
          ? event.target.closest("a, button, [data-magnetic='true']")
          : null;

      setActive(Boolean(target));
    };

    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, [mouseX, mouseY, reduced]);

  if (reduced) return null;

  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[100] hidden md:block"
        style={{ x, y, translateX: "-50%", translateY: "-50%" }}
      >
        <motion.div
          animate={{ width: active ? 40 : 8, height: active ? 40 : 8, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="rounded-full border border-[#4DA6FF] bg-[rgba(77,166,255,0.05)] backdrop-blur-sm"
          style={{
            boxShadow: active
              ? "0 0 30px rgba(77,166,255,0.18)"
              : "0 0 12px rgba(77,166,255,0.08)",
          }}
        />
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[99] hidden h-16 w-16 rounded-full md:block"
        style={{
          x,
          y,
          translateX: "-50%",
          translateY: "-50%",
          filter: "blur(16px)",
          background: "rgba(77,166,255,0.08)",
        }}
      />
    </>
  );
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

function Reveal({ children, className = "", delay = 0 }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function AnimatedHeadline({ lines }: { lines: string[] }) {
  return (
    <div className="space-y-1 sm:space-y-3">
      {lines.map((line, index) => (
        <div key={line} className="overflow-hidden">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.6 }}
            variants={{
              hidden: {},
              show: {
                transition: { staggerChildren: 0.03, delayChildren: index * 0.08 },
              },
            }}
            className="flex flex-wrap lg:flex-nowrap lg:whitespace-nowrap"
          >
            {line.split("").map((char, charIndex) => (
              <motion.span
                key={`${char}-${charIndex}`}
                variants={{
                  hidden: { y: "110%", opacity: 0 },
                  show: { y: 0, opacity: 1 },
                }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="inline-block"
              >
                {char === " " ? "\u00A0" : char}
              </motion.span>
            ))}
          </motion.div>
        </div>
      ))}
    </div>
  );
}

function normalizeWebsiteUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function getCompanyFromWebsite(value: string) {
  try {
    const hostname = new URL(value).hostname.replace(/^www\./, "");
    const label = hostname.split(".")[0] ?? "";
    return label
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  } catch {
    return "";
  }
}

function Hero() {
  const router = useRouter();
  const [website, setWebsite] = useState("");
  const [isPending, startTransition] = useTransition();
  const websiteInputRef = useRef<HTMLInputElement | null>(null);
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);

  function handleStartRebuilding() {
    const normalizedWebsite = normalizeWebsiteUrl(website);

    if (!normalizedWebsite) {
      return;
    }

    const company = getCompanyFromWebsite(normalizedWebsite);
    const nextHref = `/dashboard/new?website=${encodeURIComponent(normalizedWebsite)}&company=${encodeURIComponent(company)}&autostart=website`;

    startTransition(async () => {
      const client = createSupabaseBrowserClient();

      if (!client) {
        router.push(nextHref);
        return;
      }

      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        router.push(nextHref);
        return;
      }

      router.push(`/auth?mode=signin&redirectTo=${encodeURIComponent(nextHref)}`);
    });
  }

  return (
    <section
      ref={ref}
      className="relative min-h-screen overflow-hidden px-6 pb-6 pt-6 sm:px-10 lg:px-16"
    >
      <SkyBackground />

      <motion.div
        style={{ y }}
        className="relative z-10 mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-[1440px] flex-col"
      >
        <header className="flex items-center justify-between py-5">
          <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.7)]">
            Pitch
          </div>
          <nav className="hidden items-center gap-4 text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.6)] md:flex">
            <a
              href="#flow"
              className="rounded-full px-3 py-2 text-[rgba(10,15,26,0.6)] transition-all hover:bg-[#0A0F1A] hover:!text-[#F8FAFC]"
            >
              flow
            </a>
            <a
              href="#proposals"
              className="rounded-full px-3 py-2 text-[rgba(10,15,26,0.6)] transition-all hover:bg-[#0A0F1A] hover:!text-[#F8FAFC]"
            >
              live proposals
            </a>
            <a
              href="#contact"
              className="rounded-full px-3 py-2 text-[rgba(10,15,26,0.6)] transition-all hover:bg-[#0A0F1A] hover:!text-[#F8FAFC]"
            >
              contact
            </a>
            <Link
              href="/auth?mode=signin"
              className="rounded-full px-3 py-2 text-[rgba(10,15,26,0.6)] transition-all hover:bg-[#0A0F1A] hover:!text-[#F8FAFC]"
            >
              sign in
            </Link>
            <Link
              href="/auth?mode=signup"
              className="rounded-full border border-white/70 bg-white/55 px-4 py-2 text-[rgba(10,15,26,0.92)] backdrop-blur-md transition-colors hover:bg-white/75"
            >
              sign up
            </Link>
          </nav>
        </header>

        <div className="flex flex-1 items-center justify-center py-4 sm:py-6">
          <div className="flex w-full max-w-[74rem] flex-col items-center text-center">
            <Reveal className="mb-5 text-[0.68rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.55)]">
              ai-powered proposal engine
            </Reveal>
            <div className="max-w-none pb-3 text-[7vw] font-[250] leading-[1] tracking-[-0.045em] text-[#0A0F1A] sm:text-[5.5vw] lg:text-[2.45rem] xl:text-[2.8rem]">
              <AnimatedHeadline lines={["turn any website into a winning proposal"]} />
            </div>
            <Reveal
              delay={0.18}
              className="mt-4 max-w-xl text-sm font-light leading-7 text-[rgba(10,15,26,0.62)] sm:text-base"
            >
              drop in a website url and we&apos;ll pull the raw material for a sharper proposal.
            </Reveal>

            <Reveal delay={0.28} className="mt-7 w-full max-w-[58rem]">
            <motion.div
              whileHover={{ y: -8 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              onClick={() => websiteInputRef.current?.focus()}
              className="relative w-full rounded-[2.2rem] border border-[rgba(10,15,26,0.16)] bg-[rgba(10,15,26,0.9)] p-6 text-white backdrop-blur-2xl sm:p-8"
              style={{
                boxShadow:
                  "0 20px 60px rgba(77,166,255,0.10), inset 0 1px 0 rgba(255,255,255,0.08)",
              }}
            >
              <div className="flex min-h-[9.5rem] flex-col justify-between gap-4">
                <div>
                  <div className="mb-4 text-[0.68rem] uppercase tracking-[0.28em] text-white/45">
                    website rebuild
                  </div>
                  <label htmlFor="hero-website" className="sr-only">
                    website url
                  </label>
                  <input
                    ref={websiteInputRef}
                    id="hero-website"
                    type="url"
                    inputMode="url"
                    placeholder="enter the website you want to rebuild"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleStartRebuilding();
                      }
                    }}
                    className="w-full border-0 bg-transparent p-0 text-[1.2rem] font-[280] leading-[1.25] tracking-[-0.045em] text-white outline-none placeholder:text-white/45 sm:text-[1.45rem]"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-[0.72rem] uppercase tracking-[0.24em] text-white/45">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4DA6FF]" />
                    ready to scan
                  </div>
                  <PitchButton
                    color="primary"
                    radius="full"
                    isLoading={isPending}
                    onPress={handleStartRebuilding}
                    className="h-12 px-6"
                  >
                    Start rebuilding
                  </PitchButton>
                </div>
              </div>
            </motion.div>
            </Reveal>

            <Reveal delay={0.34} className="mt-8 w-full">
              <div className="rounded-[1.75rem] border border-[rgba(10,15,26,0.12)] bg-white/28 px-6 py-5 backdrop-blur-xl">
                <p className="text-sm font-light text-[rgba(10,15,26,0.64)]">
                  teams from top companies build with pitch
                </p>
                <div className="relative mt-5 overflow-hidden">
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-[linear-gradient(90deg,rgba(247,250,255,0.9),rgba(247,250,255,0))]" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-[linear-gradient(270deg,rgba(247,250,255,0.9),rgba(247,250,255,0))]" />
                  <motion.div
                    animate={{ x: ["0%", "-33.333%"] }}
                    transition={{ repeat: Infinity, duration: 18, ease: "linear" }}
                    className="flex w-max items-center gap-10 text-[1.7rem] font-[280] tracking-[-0.04em] text-[rgba(10,15,26,0.7)] sm:gap-14"
                  >
                    {[...topUsers, ...topUsers, ...topUsers].map((company, index) => (
                      <motion.span
                        key={`${company}-${index}`}
                        animate={{ opacity: [0.45, 1, 0.45] }}
                        transition={{
                          repeat: Infinity,
                          duration: 3.2,
                          delay: (index % topUsers.length) * 0.22,
                          ease: "easeInOut",
                        }}
                        className="whitespace-nowrap"
                      >
                        {company}
                      </motion.span>
                    ))}
                  </motion.div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function FlowSection() {
  const reduced = usePrefersReducedMotion();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (reduced) return;

    const interval = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % steps.length);
    }, 3200);

    return () => window.clearInterval(interval);
  }, [reduced]);

  const currentStep = steps[activeStep];

  return (
    <section id="flow" className="relative px-6 py-10 sm:px-10 lg:px-16 lg:py-12">
      <div
        className="mx-auto max-w-[1440px] overflow-hidden rounded-[2.6rem] border border-[rgba(10,15,26,0.12)] bg-[rgba(10,15,26,0.92)] px-6 py-8 text-white sm:px-8 lg:px-10 lg:py-10"
        style={{
          boxShadow:
            "0 28px 90px rgba(10,15,26,0.12), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.72rem] uppercase tracking-[0.32em] text-white/45">meet pitch</p>
            <h2 className="mt-3 text-4xl font-[260] leading-none tracking-[-0.05em] text-white sm:text-5xl">
              one compact flow, end to end
            </h2>
          </div>
          <p className="max-w-md text-sm leading-7 text-white/58 sm:text-base">
            click any step to jump around, or let the section rotate on its own while the visual updates.
          </p>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] lg:gap-12">
          <motion.div
            key={currentStep.number}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[2rem] border border-white/8 bg-[rgba(255,255,255,0.04)] p-5 sm:p-6"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(77,166,255,0.24),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.12),transparent_30%)]" />
            <div className="relative">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#FF6E6E]" />
                <span className="h-3 w-3 rounded-full bg-[#FFC364]" />
                <span className="h-3 w-3 rounded-full bg-[#62D28F]" />
              </div>

              <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(244,248,255,0.92))] p-4 text-[#0A0F1A] sm:p-6">
                <div className="rounded-[1rem] border border-slate-200/80 bg-white/90 p-3 shadow-[0_12px_30px_rgba(10,15,26,0.06)]">
                  <div className="h-7 rounded-full bg-[linear-gradient(90deg,#f1f5f9,#ffffff)]" />
                </div>

                <div className="relative mt-5 h-[260px] sm:h-[330px]">
                  {activeStep === 0 ? (
                    <motion.div
                      initial={{ opacity: 0.5, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-4"
                    >
                      <div className="rounded-[1.5rem] bg-[linear-gradient(135deg,#f58ac4_0%,#b5c6ff_48%,#ff8d5e_100%)] p-6 text-white shadow-[0_20px_40px_rgba(245,138,196,0.22)]">
                        <div className="text-xs uppercase tracking-[0.3em] text-white/70">live website scan</div>
                        <div className="mt-4 text-2xl font-medium tracking-[-0.04em]">pulling structure, copy, and visual cues</div>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[1.25rem] bg-[#f8dfe8] p-4">
                          <div className="h-4 w-16 rounded-full bg-[#ebb4c7]" />
                          <div className="mt-4 space-y-2">
                            <div className="h-3 rounded-full bg-[#efc4d1]" />
                            <div className="h-3 w-5/6 rounded-full bg-[#efc4d1]" />
                            <div className="h-3 w-2/3 rounded-full bg-[#efc4d1]" />
                          </div>
                        </div>
                        <div className="rounded-[1.25rem] bg-[#fbe2d8] p-4">
                          <div className="flex h-full items-end gap-2">
                            {[40, 68, 52, 82].map((height, index) => (
                              <motion.span
                                key={height}
                                animate={{ height: [`${Math.max(24, height - 18)}%`, `${height}%`, `${Math.max(24, height - 8)}%`] }}
                                transition={{ repeat: Infinity, duration: 2.4, delay: index * 0.14, ease: "easeInOut" }}
                                className="w-full rounded-full bg-[#f0c0a7]"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-[1.25rem] bg-white/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
                        <div className="h-3 w-40 rounded-full bg-slate-200" />
                        <div className="mt-3 h-3 w-3/4 rounded-full bg-slate-100" />
                      </div>
                    </motion.div>
                  ) : null}

                  {activeStep === 1 ? (
                    <motion.div
                      initial={{ opacity: 0.5, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div className="rounded-[1.5rem] border border-slate-200/70 bg-[linear-gradient(135deg,#f7f9ff_0%,#edf5ff_100%)] p-5">
                        <div className="text-xs uppercase tracking-[0.3em] text-slate-400">ai rebuild in motion</div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-[1.15fr_0.85fr]">
                          <div className="rounded-[1.2rem] bg-white p-4 shadow-[0_14px_26px_rgba(77,166,255,0.12)]">
                            <div className="h-4 w-24 rounded-full bg-slate-200" />
                            <motion.div
                              animate={{ width: ["46%", "88%", "70%"] }}
                              transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut" }}
                              className="mt-5 h-14 rounded-[1rem] bg-[linear-gradient(90deg,#4DA6FF,#8CC7FF)]"
                            />
                            <div className="mt-4 space-y-2">
                              <div className="h-3 rounded-full bg-slate-100" />
                              <div className="h-3 w-5/6 rounded-full bg-slate-100" />
                              <div className="h-3 w-2/3 rounded-full bg-slate-100" />
                            </div>
                          </div>
                          <div className="rounded-[1.2rem] bg-[#0f172a] p-4 text-white shadow-[0_18px_34px_rgba(15,23,42,0.16)]">
                            <div className="text-xs uppercase tracking-[0.28em] text-white/45">proposal output</div>
                            <motion.div
                              animate={{ y: [0, -5, 0] }}
                              transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                              className="mt-4 rounded-[1rem] bg-white/8 p-4"
                            >
                              <div className="h-3 w-20 rounded-full bg-white/20" />
                              <div className="mt-4 h-20 rounded-[1rem] bg-[linear-gradient(135deg,rgba(77,166,255,0.65),rgba(255,255,255,0.14))]" />
                            </motion.div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-3">
                        {["brand", "copy", "layout", "cta"].map((token, index) => (
                          <motion.span
                            key={token}
                            animate={{ opacity: [0.35, 1, 0.35], y: [0, -3, 0] }}
                            transition={{ repeat: Infinity, duration: 2.6, delay: index * 0.18, ease: "easeInOut" }}
                            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-500"
                          >
                            {token}
                          </motion.span>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}

                  {activeStep === 2 ? (
                    <motion.div
                      initial={{ opacity: 0.5, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex h-full flex-col justify-between"
                    >
                      <div className="rounded-[1.5rem] bg-[linear-gradient(135deg,#07111f_0%,#153a74_48%,#4da6ff_100%)] p-5 text-white shadow-[0_20px_40px_rgba(77,166,255,0.25)]">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-xs uppercase tracking-[0.3em] text-white/55">share and close</div>
                            <div className="mt-3 text-2xl font-medium tracking-[-0.04em]">send the live proposal, then watch engagement</div>
                          </div>
                          <motion.div
                            animate={{ scale: [1, 1.08, 1], rotate: [0, 3, 0] }}
                            transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
                            className="rounded-full bg-white/12 px-4 py-2 text-sm uppercase tracking-[0.22em] text-white/80"
                          >
                            sent
                          </motion.div>
                        </div>
                        <div className="mt-6 grid gap-4 sm:grid-cols-3">
                          {[
                            { label: "opens", value: "12" },
                            { label: "replays", value: "4" },
                            { label: "replies", value: "3" },
                          ].map((stat) => (
                            <div key={stat.label} className="rounded-[1rem] bg-white/10 p-4 backdrop-blur-sm">
                              <div className="text-xs uppercase tracking-[0.24em] text-white/55">{stat.label}</div>
                              <div className="mt-3 text-3xl font-medium tracking-[-0.05em] text-white">{stat.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 rounded-[1.25rem] border border-slate-200/70 bg-white p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-[linear-gradient(135deg,#4DA6FF,#8CC7FF)]" />
                          <div className="flex-1">
                            <div className="h-3 w-28 rounded-full bg-slate-200" />
                            <div className="mt-2 h-3 w-2/3 rounded-full bg-slate-100" />
                          </div>
                          <div className="rounded-full bg-[#0A0F1A] px-4 py-2 text-xs uppercase tracking-[0.22em] text-white">
                            live
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>

          <div className="space-y-4">
            {steps.map((step, index) => {
              const isActive = index === activeStep;

              return (
                <motion.button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStep(index)}
                  whileHover={{ x: 4 }}
                  className={`w-full rounded-[1.6rem] border px-5 py-5 text-left transition-all ${
                    isActive
                      ? "border-[#4DA6FF]/30 bg-white text-[#0A0F1A] shadow-[0_18px_40px_rgba(77,166,255,0.16)]"
                      : "border-white/8 bg-white/[0.03] text-white/55 hover:border-white/16 hover:bg-white/[0.05] hover:text-white/80"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`text-[0.72rem] uppercase tracking-[0.32em] ${isActive ? "text-[#4DA6FF]" : "text-white/35"}`}>
                      {step.number}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={`text-2xl font-[260] leading-none tracking-[-0.04em] sm:text-[2rem] ${isActive ? "text-[#0A0F1A]" : "text-white/55"}`}>
                        {step.title}
                      </div>
                      <p className={`mt-3 max-w-xl text-sm leading-7 sm:text-base ${isActive ? "text-[rgba(10,15,26,0.62)]" : "text-white/42"}`}>
                        {step.description}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function LiveProposals() {
  return (
    <section
      id="proposals"
      className="relative overflow-hidden px-6 py-8 sm:px-10 lg:px-16 lg:py-9"
    >
      <div className="mx-auto max-w-[1440px]">
        <Reveal>
          <div className="mb-4 text-center">
            <div className="mx-auto max-w-4xl">
              <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.48)]">
                live proposals
              </div>
              <h3 className="mt-3 whitespace-nowrap text-[5.8vw] font-[250] leading-[1] tracking-[-0.045em] text-[#0A0F1A] sm:text-[4.4vw] lg:text-[2.45rem] xl:text-[2.8rem]">
                premium output, without fabricated proof.
              </h3>
            </div>
          </div>
        </Reveal>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {liveProposals.map((proposal, index) => (
            <Reveal key={proposal.title} delay={index * 0.05}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className="group flex h-[19.5rem] overflow-hidden rounded-[1.5rem] border border-[rgba(10,15,26,0.1)] bg-white/42 p-3 backdrop-blur-2xl"
                style={{
                  boxShadow:
                    "0 18px 50px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
                }}
              >
                <div className="flex h-full w-full flex-col">
                  <div
                    className="relative h-[12.9rem] overflow-hidden rounded-[1.2rem] border border-white/60 p-3 shadow-[0_12px_30px_rgba(10,15,26,0.12)]"
                    style={{ background: proposal.image }}
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF6E6E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFC364]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#62D28F]" />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(180deg,rgba(10,15,26,0),rgba(10,15,26,0.62))]" />
                    <div className="relative flex h-full flex-col justify-between">
                      <div className="text-[0.58rem] uppercase tracking-[0.28em] text-white/65">
                        {proposal.eyebrow}
                      </div>
                      <div className="rounded-[0.95rem] bg-white/10 p-3 backdrop-blur-sm">
                        <div className="text-[1.2rem] font-[260] leading-[0.95] tracking-[-0.05em] text-white">
                          {proposal.title}
                        </div>
                        <div className="mt-3 h-1 w-20 rounded-full bg-white/30">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${60 + index * 8}%` }}
                            viewport={{ once: true, amount: 0.6 }}
                            transition={{ duration: 0.9, delay: index * 0.08 }}
                            className="h-full rounded-full bg-[#4DA6FF]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col px-1 pb-1 pt-3">
                    <div className="text-[0.68rem] uppercase tracking-[0.26em] text-[rgba(10,15,26,0.38)]">
                      {proposal.title}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[rgba(10,15,26,0.62)]">
                      {proposal.summary}
                    </p>
                  </div>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function MetricsSection() {
  const values = useMemo(() => metrics.map((metric) => metric.value), []);
  const [displayValues, setDisplayValues] = useState(values.map(() => 0));

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 1400;

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);

      setDisplayValues(values.map((value) => Math.round(value * eased)));

      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [values]);

  return (
    <section className="relative px-6 py-5 sm:px-10 lg:px-16 lg:py-6">
      <div
        className="mx-auto max-w-[1440px] overflow-hidden rounded-[2.5rem] border border-[rgba(10,15,26,0.12)] bg-[rgba(10,15,26,0.92)] px-8 py-7 backdrop-blur-2xl sm:px-12 lg:px-14 lg:py-8"
        style={{
          boxShadow:
            "0 28px 90px rgba(10,15,26,0.12), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative grid gap-4 lg:grid-cols-4">
          {metrics.map((metric, index) => (
            <Reveal key={metric.label} delay={index * 0.05}>
              <div className="rounded-[1.8rem] border border-white/8 bg-[rgba(255,255,255,0.04)] px-5 py-6 text-white">
                <div className="text-[0.68rem] uppercase tracking-[0.28em] text-white/42">
                  {metric.label}
                </div>
                <div className="mt-4 text-[3.2rem] font-[250] leading-none tracking-[-0.08em] text-white sm:text-[4rem]">
                  {displayValues[index]}
                  {metric.suffix}
                </div>
                <div className="mt-4 h-px w-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${55 + index * 10}%` }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.9, delay: index * 0.08 }}
                    className="h-full bg-[#4DA6FF]"
                  />
                </div>
                <p className="mt-4 text-sm leading-6 text-white/55">
                  {metric.detail}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Philosophy() {
  const words =
    "we believe proposals should feel like the product itself, not a document attached to an email.".split(
      " ",
    );

  return (
    <section className="px-6 py-20 sm:px-10 lg:px-16 lg:py-24">
      <div className="mx-auto max-w-5xl text-center">
        <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.45)]">
          philosophy
        </div>
        <div className="mt-8 text-3xl font-[260] leading-[1.08] tracking-[-0.055em] text-[#0A0F1A] sm:text-5xl lg:text-[4.5rem]">
          {words.map((word, index) => {
            const highlight = word.includes("product") || word.includes("itself,");

            return (
              <motion.span
                key={`${word}-${index}`}
                initial={{ opacity: 0.12, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.65 }}
                transition={{ duration: 0.6, delay: index * 0.03 }}
                className={`mr-[0.28em] inline-block ${highlight ? "text-[#4DA6FF]" : ""}`}
              >
                {word}
              </motion.span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const original = "start your next deal";
  const [scramble, setScramble] = useState(original);
  const scrambleTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (scrambleTimer.current) {
        clearInterval(scrambleTimer.current);
      }
    };
  }, []);

  const onHover = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let iteration = 0;

    if (scrambleTimer.current) {
      clearInterval(scrambleTimer.current);
    }

    scrambleTimer.current = setInterval(() => {
      setScramble(
        original
          .split("")
          .map((char, index) => {
            if (char === " ") return " ";
            if (index < iteration) return original[index] ?? char;
            return chars[Math.floor(Math.random() * chars.length)] ?? char;
          })
          .join(""),
      );

      iteration += 0.5;

      if (iteration >= original.length) {
        if (scrambleTimer.current) {
          clearInterval(scrambleTimer.current);
        }
        scrambleTimer.current = null;
        setScramble(original);
      }
    }, 28);
  };

  return (
    <section id="contact" className="px-6 pb-12 pt-8 sm:px-10 lg:px-16 lg:pb-18">
      <div
        className="mx-auto max-w-[1440px] rounded-[2.5rem] border border-white/60 bg-[rgba(255,255,255,0.44)] px-8 py-14 text-center backdrop-blur-2xl sm:px-12 lg:px-16 lg:py-20"
        style={{
          boxShadow:
            "0 24px 80px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.82)",
        }}
      >
        <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.45)]">
          contact
        </div>
        <button
          type="button"
          onMouseEnter={onHover}
          className="mt-6 bg-transparent text-4xl font-[260] leading-none tracking-[-0.06em] text-[#0A0F1A] sm:text-6xl lg:text-[6rem]"
        >
          {scramble}
        </button>
        <p className="mx-auto mt-6 max-w-2xl text-base font-light leading-8 text-[rgba(10,15,26,0.58)] sm:text-lg">
          Use a simple CTA here or replace this block with your live email or product entry point
          when available.
        </p>
        <div className="mt-10">
          <MagneticLink href="#">launch proposal flow</MagneticLink>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="px-6 pb-10 sm:px-10 lg:px-16">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between border-t border-[rgba(10,15,26,0.08)] pt-6 text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.42)]">
        <div>Pitch</div>
        <div className="flex items-center gap-3">
          <motion.span
            animate={{ opacity: [0.35, 1, 0.35] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
            className="h-1.5 w-1.5 rounded-full bg-[#4DA6FF]"
          />
          designed above the noise
        </div>
      </div>
    </footer>
  );
}

export default function PitchAwwwardsLanding() {
  return (
    <main
      className="min-h-screen overflow-x-hidden bg-[#F7FAFF] text-[#0A0F1A] selection:bg-[rgba(77,166,255,0.22)]"
      style={{
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <SoftCursor />
      <Hero />
      <FlowSection />
      <LiveProposals />
      <MetricsSection />
      <Philosophy />
      <Contact />
      <Footer />
    </main>
  );
}
