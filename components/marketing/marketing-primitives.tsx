"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

type PitchRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

type PitchGlassPanelProps = {
  children: ReactNode;
  className?: string;
  variant?: "default" | "strong";
};

type PitchMagneticLinkProps = {
  children: ReactNode;
  href: string;
  className?: string;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function PitchAmbientBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#EAF4FF_0%,#F7FAFF_52%,#F5EFE6_100%)]" />
      <div className="absolute right-[-10%] top-[-10%] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.96)_0%,rgba(77,166,255,0.16)_35%,rgba(77,166,255,0)_72%)] blur-3xl" />
      <div className="absolute left-[-12%] top-[18%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.85)_0%,rgba(255,255,255,0.18)_45%,rgba(255,255,255,0)_75%)] blur-3xl" />
      <div className="absolute bottom-[-8rem] left-1/2 h-[22rem] w-[85%] -translate-x-1/2 rounded-[999px] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.78)_0%,rgba(255,255,255,0.3)_40%,rgba(255,255,255,0)_74%)] blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(10,15,26,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(10,15,26,0.05) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.1) 55%, transparent)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-multiply"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.72), transparent 28%), radial-gradient(circle at 80% 0%, rgba(77,166,255,0.14), transparent 22%), radial-gradient(circle at 50% 80%, rgba(255,255,255,0.82), transparent 30%)",
        }}
      />
    </>
  );
}

export function PitchReveal({ children, className, delay = 0 }: PitchRevealProps) {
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

export function PitchGlassPanel({ children, className, variant = "default" }: PitchGlassPanelProps) {
  return (
    <div
      className={cn(
        "rounded-[2rem] border border-white/70 backdrop-blur-2xl",
        variant === "strong"
          ? "bg-white/68 shadow-[0_24px_80px_rgba(77,166,255,0.08),inset_0_1px_0_rgba(255,255,255,0.82)]"
          : "bg-white/44 shadow-[0_18px_60px_rgba(77,166,255,0.08),inset_0_1px_0_rgba(255,255,255,0.7)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PitchMagneticLink({ children, href, className }: PitchMagneticLinkProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 180, damping: 16, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 180, damping: 16, mass: 0.35 });

  function handleMove(event: React.MouseEvent<HTMLAnchorElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - (rect.left + rect.width / 2);
    const py = event.clientY - (rect.top + rect.height / 2);
    x.set(px * 0.14);
    y.set(py * 0.14);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div style={{ x: springX, y: springY }}>
      <Link
        href={href}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className={cn(
          "group inline-flex items-center gap-3 text-[0.72rem] uppercase tracking-[0.28em] text-slate-700",
          className,
        )}
      >
        <span>{children}</span>
        <span className="relative block h-px w-16 overflow-hidden bg-slate-900/12">
          <span className="absolute inset-y-0 left-0 w-full origin-left scale-x-0 bg-[#4DA6FF] transition-transform duration-500 group-hover:scale-x-100" />
        </span>
        <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
      </Link>
    </motion.div>
  );
}
