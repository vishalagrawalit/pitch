"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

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
  { title: "northstar.studio", status: "shared" },
  { title: "atelierbrand.co", status: "draft" },
  { title: "lumedigital.io", status: "shared" },
  { title: "havencreative.ai", status: "draft" },
];

const metrics = [
  "total pitches",
  "total views",
  "feedback received",
  "avg session time",
];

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

function Hero() {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);

  return (
    <section
      ref={ref}
      className="relative min-h-screen overflow-hidden px-6 pb-10 pt-8 sm:px-10 lg:px-16"
    >
      <SkyBackground />

      <motion.div
        style={{ y }}
        className="relative z-10 mx-auto flex min-h-[92vh] w-full max-w-[1440px] flex-col justify-between"
      >
        <header className="flex items-center justify-between py-5">
          <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.7)]">
            Pitch
          </div>
          <nav className="hidden items-center gap-8 text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.6)] md:flex">
            <a href="#flow" className="transition-colors hover:text-[rgba(10,15,26,0.95)]">
              flow
            </a>
            <a
              href="#proposals"
              className="transition-colors hover:text-[rgba(10,15,26,0.95)]"
            >
              live proposals
            </a>
            <a href="#contact" className="transition-colors hover:text-[rgba(10,15,26,0.95)]">
              contact
            </a>
            <Link
              href="/auth?mode=signin"
              className="transition-colors hover:text-[rgba(10,15,26,0.95)]"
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

        <div className="grid items-center gap-10 pb-8 pt-10 lg:grid-cols-[minmax(0,1.18fr)_minmax(320px,420px)] lg:gap-12 lg:pb-14 lg:pt-14">
          <div>
            <Reveal className="mb-8 text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.55)]">
              ai-powered proposal engine
            </Reveal>
            <div className="max-w-[12ch] text-[8vw] font-[250] leading-[0.88] tracking-[-0.07em] text-[#0A0F1A] sm:text-[8vw] lg:max-w-none lg:text-[6.4rem] xl:text-[7.3rem]">
              <AnimatedHeadline lines={["turn any website into", "a winning proposal"]} />
            </div>
            <Reveal
              delay={0.18}
              className="mt-10 max-w-xl text-base font-light leading-8 text-[rgba(10,15,26,0.62)] sm:text-lg"
            >
              Pitch transforms a prospect site into a premium proposal experience that feels
              closer to a product teaser than a document attachment.
            </Reveal>
            <Reveal delay={0.26} className="mt-12">
              <MagneticLink>start building</MagneticLink>
            </Reveal>
          </div>

          <Reveal delay={0.28} className="lg:justify-self-end lg:self-center">
            <motion.div
              whileHover={{ y: -8 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              className="relative w-full max-w-md rounded-[2rem] border border-white/60 bg-[rgba(255,255,255,0.46)] p-6 backdrop-blur-2xl"
              style={{
                boxShadow:
                  "0 20px 60px rgba(77,166,255,0.10), inset 0 1px 0 rgba(255,255,255,0.7)",
              }}
            >
              <div className="mb-10 text-[0.68rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.45)]">
                cloud note
              </div>
              <p className="max-w-[24ch] text-2xl font-[280] leading-[1.2] tracking-[-0.045em] text-[#0A0F1A] sm:text-[2rem]">
                the proposal becomes the product teaser, not an attachment nobody reads.
              </p>
              <div className="mt-12 flex items-center gap-3 text-[0.72rem] uppercase tracking-[0.24em] text-[rgba(10,15,26,0.45)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4DA6FF]" />
                above the noise
              </div>
            </motion.div>
          </Reveal>
        </div>
      </motion.div>
    </section>
  );
}

function FlowSection() {
  return (
    <section id="flow" className="relative px-6 py-10 sm:px-10 lg:px-16 lg:py-16">
      <div className="mx-auto max-w-[1440px] space-y-16 lg:space-y-24">
        {steps.map((step, index) => (
          <Reveal key={step.number}>
            <div className="grid min-h-[60vh] items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
              <div className="relative">
                <div className="text-[5.2rem] font-[250] leading-none tracking-[-0.08em] text-transparent [-webkit-text-stroke:1px_rgba(10,15,26,0.18)] sm:text-[7rem] lg:text-[10rem]">
                  {step.number}
                </div>
                <h2 className="mt-4 text-5xl font-[260] leading-[0.95] tracking-[-0.06em] text-[#0A0F1A] sm:text-7xl lg:text-[6.5rem]">
                  {step.title}
                </h2>
                <p className="mt-8 max-w-md text-base font-light leading-8 text-[rgba(10,15,26,0.58)] sm:text-lg">
                  {step.description}
                </p>
              </div>

              <motion.div
                whileInView={{ opacity: 1, y: 0 }}
                initial={{ opacity: 0, y: 24 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8, delay: 0.08 }}
                className="relative h-[320px] overflow-hidden rounded-[2.2rem] border border-white/60 bg-[rgba(255,255,255,0.32)] backdrop-blur-2xl sm:h-[420px]"
                style={{
                  boxShadow:
                    "0 20px 70px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
                }}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.95),transparent_28%),radial-gradient(circle_at_70%_40%,rgba(77,166,255,0.14),transparent_18%),linear-gradient(180deg,rgba(255,255,255,0.58),rgba(255,255,255,0.16))]" />
                {index === 0 ? (
                  <>
                    <motion.div
                      animate={{ x: ["-10%", "108%"] }}
                      transition={{ repeat: Infinity, duration: 3.6, ease: "linear" }}
                      className="absolute top-0 h-full w-24 bg-[linear-gradient(90deg,transparent,rgba(77,166,255,0.16),transparent)] blur-xl"
                    />
                    <div className="absolute inset-x-[12%] top-1/2 h-px -translate-y-1/2 bg-[rgba(10,15,26,0.12)]" />
                    <div className="absolute inset-x-[16%] top-1/2 h-16 -translate-y-1/2 rounded-full border border-[rgba(77,166,255,0.16)]" />
                  </>
                ) : null}
                {index === 1 ? (
                  <>
                    <motion.div
                      animate={{ y: [0, -18, 0] }}
                      transition={{ repeat: Infinity, duration: 4.2, ease: "easeInOut" }}
                      className="absolute left-[12%] top-[18%] text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.4)]"
                    >
                      structure
                    </motion.div>
                    <motion.div
                      animate={{ x: [0, 40, 0] }}
                      transition={{ repeat: Infinity, duration: 5.2, ease: "easeInOut" }}
                      className="absolute left-[20%] top-[38%] text-4xl tracking-[-0.06em] text-[rgba(10,15,26,0.86)]"
                    >
                      narrative
                    </motion.div>
                    <motion.div
                      animate={{ x: [0, -32, 0] }}
                      transition={{ repeat: Infinity, duration: 4.8, ease: "easeInOut" }}
                      className="absolute left-[42%] top-[54%] text-xl font-light tracking-[0.08em] text-[rgba(10,15,26,0.46)]"
                    >
                      copy
                    </motion.div>
                    <motion.div
                      animate={{ rotate: [0, 1.5, 0, -1.5, 0] }}
                      transition={{ repeat: Infinity, duration: 5.6, ease: "easeInOut" }}
                      className="absolute inset-x-[14%] bottom-[18%] h-px bg-[linear-gradient(90deg,transparent,rgba(77,166,255,0.5),transparent)]"
                    />
                  </>
                ) : null}
                {index === 2 ? (
                  <>
                    {[0, 1, 2].map((ring) => (
                      <motion.div
                        key={ring}
                        animate={{ scale: [0.6, 1.3], opacity: [0.38, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 3.2,
                          delay: ring * 0.55,
                          ease: "easeOut",
                        }}
                        className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(77,166,255,0.22)]"
                      />
                    ))}
                    <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4DA6FF] shadow-[0_0_24px_rgba(77,166,255,0.45)]" />
                  </>
                ) : null}
              </motion.div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function LiveProposals() {
  return (
    <section
      id="proposals"
      className="relative overflow-hidden px-6 py-12 sm:px-10 lg:px-16 lg:py-18"
    >
      <div className="mx-auto max-w-[1440px]">
        <Reveal>
          <div className="mb-10 flex items-end justify-between gap-8">
            <div>
              <div className="text-[0.72rem] uppercase tracking-[0.32em] text-[rgba(10,15,26,0.48)]">
                live proposals
              </div>
              <h3 className="mt-4 max-w-2xl text-4xl font-[260] leading-[0.95] tracking-[-0.06em] text-[#0A0F1A] sm:text-6xl lg:text-[5.5rem]">
                premium output, without fabricated proof.
              </h3>
            </div>
          </div>
        </Reveal>

        <div className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] sm:-mx-10 sm:px-10 lg:-mx-16 lg:px-16">
          <div className="flex w-max gap-5 pb-4 pt-4">
            {liveProposals.map((proposal, index) => (
              <motion.div
                key={proposal.title}
                whileHover={{ y: -10, scale: 1.015 }}
                transition={{ type: "spring", stiffness: 180, damping: 18 }}
                className="group relative h-[400px] w-[300px] overflow-hidden rounded-[2rem] border border-white/60 bg-[rgba(255,255,255,0.42)] p-6 backdrop-blur-2xl sm:w-[360px]"
                style={{
                  boxShadow:
                    "0 18px 60px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      index % 2 === 0
                        ? "linear-gradient(180deg, rgba(255,255,255,0.64), rgba(77,166,255,0.12))"
                        : "linear-gradient(180deg, rgba(255,255,255,0.7), rgba(214,235,255,0.55))",
                  }}
                />
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <div className="text-[0.68rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.42)]">
                      proposal {index + 1}
                    </div>
                    <div className="mt-5 text-2xl font-[280] tracking-[-0.05em] text-[#0A0F1A]">
                      {proposal.title}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-[0.72rem] uppercase tracking-[0.24em] text-[rgba(10,15,26,0.46)]">
                      <span>{proposal.status}</span>
                      <span className="transition-transform duration-500 group-hover:translate-x-1">
                        open →
                      </span>
                    </div>
                    <div className="h-px w-full bg-[rgba(10,15,26,0.08)]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${58 + index * 9}%` }}
                        viewport={{ once: true, amount: 0.5 }}
                        transition={{ duration: 1.1, delay: index * 0.08 }}
                        className="h-full bg-[#4DA6FF]"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MetricsSection() {
  const values = useMemo(() => [128, 942, 64, 18], []);
  const [displayValues, setDisplayValues] = useState([0, 0, 0, 0]);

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
    <section className="relative px-6 py-12 sm:px-10 lg:px-16 lg:py-18">
      <div
        className="mx-auto max-w-[1440px] overflow-hidden rounded-[2.5rem] border border-white/60 bg-[rgba(255,255,255,0.34)] px-8 py-10 backdrop-blur-2xl sm:px-12 lg:px-14 lg:py-14"
        style={{
          boxShadow:
            "0 18px 70px rgba(77,166,255,0.06), inset 0 1px 0 rgba(255,255,255,0.8)",
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(10,15,26,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(10,15,26,0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative grid gap-10 lg:grid-cols-4">
          {metrics.map((metric, index) => (
            <Reveal key={metric} delay={index * 0.05}>
              <div>
                <div className="text-[4rem] font-[250] leading-none tracking-[-0.08em] text-[#0A0F1A] sm:text-[5rem]">
                  {displayValues[index]}
                </div>
                <div className="mt-3 text-[0.72rem] uppercase tracking-[0.28em] text-[rgba(10,15,26,0.45)]">
                  {metric}
                </div>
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
