"use client";

import { cn } from "@/lib/utils";

type PitchProgressBarProps = {
  ariaLabel: string;
  value: number;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
};

export function PitchProgressBar({
  ariaLabel,
  value,
  className,
  trackClassName,
  indicatorClassName,
}: PitchProgressBarProps) {
  const clampedValue = Math.max(0, Math.min(100, value));

  return (
    <div
      aria-label={ariaLabel}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(clampedValue)}
      className={cn("h-3 overflow-hidden rounded-full bg-[#DCEBFF]", className, trackClassName)}
      role="progressbar"
    >
      <div
        className={cn(
          "pitch_progress-indicator h-full rounded-full bg-[linear-gradient(90deg,#4DA6FF_0%,#3C7BFF_48%,#1D4ED8_100%)] transition-[width] duration-500 ease-out",
          indicatorClassName,
        )}
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  );
}
