"use client";

import {
  Button as HeroButton,
  type ButtonProps as HeroUiButtonProps,
} from "@heroui/react";

import { cn } from "@/lib/utils";

export type PitchButtonProps = HeroUiButtonProps;

export function PitchButton({
  className,
  variant,
  color,
  size,
  radius,
  isIconOnly,
  ...props
}: PitchButtonProps) {
  const tone =
    color === "danger"
      ? "danger"
      : variant === "light"
        ? "light"
        : variant === "bordered"
          ? "bordered"
          : "primary";

  return (
    <HeroButton
      {...props}
      color={color}
      variant={variant}
      size={size}
      radius={radius ?? "full"}
      isIconOnly={isIconOnly}
      className={cn(
        "font-medium tracking-[-0.02em] transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99]",
        size === "sm" ? "h-10 px-4 text-sm" : size === "lg" ? "h-12 px-6 text-base" : "h-12 px-6 text-base",
        tone === "primary" &&
          "border border-[#4DA6FF]/20 bg-[#4DA6FF] text-[#0A0F1A] shadow-[0_12px_30px_rgba(77,166,255,0.24)]",
        tone === "light" &&
          "border border-white/70 bg-white/78 text-[#0A0F1A] shadow-[0_10px_24px_rgba(148,163,184,0.08)]",
        tone === "bordered" &&
          "border border-[rgba(10,15,26,0.12)] bg-white/72 text-[#0A0F1A] shadow-[0_10px_24px_rgba(148,163,184,0.06)]",
        tone === "danger" &&
          "border border-red-200 bg-red-500 text-white shadow-[0_12px_26px_rgba(239,68,68,0.2)]",
        isIconOnly && (size === "sm" ? "h-10 w-10 min-w-10 px-0" : "h-11 w-11 min-w-11 px-0"),
        className,
      )}
    />
  );
}
