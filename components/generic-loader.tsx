"use client";

import { useEffect, useState } from "react";
import { Card, CardBody } from "@heroui/react";
import { AnimatePresence, motion } from "framer-motion";

import { PitchProgressBar } from "@/components/ui/pitch-progress-bar";

type LoaderQuote = {
  quote: string;
  author: string;
};

const famousQuotes: LoaderQuote[] = [
  { quote: "The best way to predict the future is to invent it.", author: "Alan Kay" },
  { quote: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
  { quote: "Ideas are easy. Implementation is hard.", author: "Guy Kawasaki" },
  { quote: "Done is better than perfect.", author: "Sheryl Sandberg" },
  { quote: "Make it work, make it right, make it fast.", author: "Kent Beck" },
  {
    quote: "If I had asked people what they wanted, they would have said faster horses.",
    author: "Henry Ford",
  },
];

export function PitchGenericLoader({
  label = "loading your content",
  quoteDelayMs = 1200,
  className = "",
  compact = false,
}: {
  label?: string;
  quoteDelayMs?: number;
  className?: string;
  compact?: boolean;
}) {
  const [showQuote, setShowQuote] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<LoaderQuote | null>(null);
  const [progressValue, setProgressValue] = useState(12);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSelectedQuote(famousQuotes[Math.floor(Math.random() * famousQuotes.length)]);
      setShowQuote(true);
    }, quoteDelayMs);

    return () => window.clearTimeout(timer);
  }, [quoteDelayMs]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgressValue((current) => {
        if (current >= 92) {
          return current;
        }

        const remaining = 100 - current;
        const nextStep = Math.max(1.5, remaining * 0.08);
        return Math.min(92, current + nextStep);
      });
    }, 900);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <Card
      className={[
        "overflow-hidden border border-white/60 bg-[rgba(255,255,255,0.55)] shadow-[0_20px_70px_rgba(77,166,255,0.08)] backdrop-blur-2xl",
        className,
      ].join(" ")}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(circle at top, rgba(77,166,255,0.14), transparent 38%), linear-gradient(135deg, rgba(255,255,255,0.34), rgba(255,255,255,0.08))",
        }}
      />
      <CardBody
        className={`relative flex items-center justify-center gap-5 px-6 text-center ${
          compact ? "min-h-40 py-8" : "min-h-[50vh] py-12"
        }`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="flex max-w-xl flex-col items-center gap-5"
        >
          <div className="relative flex h-24 w-24 items-center justify-center">
            <motion.div
              aria-hidden
              className="absolute inset-0 rounded-full border border-[#4DA6FF]/20"
              animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.45, 0.9, 0.45] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              aria-hidden
              className="absolute inset-[10px] rounded-full border border-[#0A0F1A]/10"
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              style={{ borderTopColor: "rgba(77,166,255,0.85)", borderRightColor: "rgba(10,15,26,0.18)" }}
            />
            <motion.div
              aria-hidden
              className="absolute h-3 w-3 rounded-full bg-[#4DA6FF] shadow-[0_0_22px_rgba(77,166,255,0.85)]"
              animate={{ rotate: 360 }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "0 36px" }}
            />
            <motion.div
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_10px_30px_rgba(77,166,255,0.16)]"
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.div
                className="h-5 w-5 rounded-full bg-[linear-gradient(135deg,#4DA6FF_0%,#7BC0FF_100%)]"
                animate={{ scale: [0.88, 1.18, 0.88], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </div>

          <div className="space-y-2">
            <motion.p
              className="text-[0.72rem] uppercase tracking-[0.34em] text-[rgba(10,15,26,0.45)]"
              animate={{ opacity: [0.45, 0.85, 0.45] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            >
              please hang tight
            </motion.p>
            <motion.p
              className="text-lg font-semibold text-[#0A0F1A]"
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            >
              {label}
            </motion.p>
          </div>

          <div className="w-full max-w-md space-y-3">
            <PitchProgressBar
              ariaLabel={`${label} progress`}
              value={progressValue}
              className="h-2.5 bg-[#DCEBFF]/80"
            />
            <p className="text-sm text-[rgba(10,15,26,0.56)]">this can take up to 2 minutes.</p>
          </div>

          <AnimatePresence mode="wait">
            {showQuote && selectedQuote ? (
              <motion.div
                key={selectedQuote.quote}
                initial={{ opacity: 0, y: 18, scale: 0.96, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, scale: 0.98, filter: "blur(4px)" }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="max-w-lg rounded-[1.75rem] border border-white/70 bg-white/72 px-5 py-4 shadow-[0_18px_40px_rgba(77,166,255,0.08)]"
              >
                <p className="text-sm leading-7 text-[rgba(10,15,26,0.72)]">
                  &ldquo;{selectedQuote.quote}&rdquo;
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.24em] text-[rgba(10,15,26,0.45)]">
                  {selectedQuote.author}
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      </CardBody>
    </Card>
  );
}
