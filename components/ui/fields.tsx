"use client";

import type { ComponentProps, ReactNode } from "react";
import { Input as HeroInput, Textarea as HeroTextarea } from "@heroui/react";

import { cn } from "@/lib/utils";

type HeroInputProps = ComponentProps<typeof HeroInput>;
type HeroTextareaProps = ComponentProps<typeof HeroTextarea>;

type FieldShellProps = {
  label?: ReactNode;
  description?: ReactNode;
  className?: string;
  children: ReactNode;
};

function PitchFieldShell({ label, description, className, children }: FieldShellProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {label ? <p className="text-sm text-[rgba(10,15,26,0.52)]">{label}</p> : null}
      {children}
      {description ? <p className="text-xs text-[rgba(10,15,26,0.48)]">{description}</p> : null}
    </div>
  );
}

export function PitchTextField({
  label,
  description,
  className,
  classNames,
  variant,
  radius,
  ...props
}: HeroInputProps) {
  return (
    <PitchFieldShell label={label} description={description} className={className}>
      <HeroInput
        {...props}
        variant={variant ?? "bordered"}
        radius={radius ?? "lg"}
        classNames={{
          ...classNames,
          base: cn("w-full", classNames?.base),
          mainWrapper: cn("w-full", classNames?.mainWrapper),
          inputWrapper: cn(
            "min-h-14 border border-slate-200 bg-white/88 px-4 shadow-none data-[hover=true]:border-slate-300 group-data-[focus=true]:border-slate-200 group-data-[focus=true]:ring-0 group-data-[focus-visible=true]:ring-0",
            classNames?.inputWrapper,
          ),
          innerWrapper: cn("items-center", classNames?.innerWrapper),
          input: cn(
            "text-[rgba(10,15,26,0.92)] outline-none focus:outline-none focus:ring-0 focus-visible:outline-none",
            classNames?.input,
          ),
          label: "hidden",
          description: "hidden",
        }}
      />
    </PitchFieldShell>
  );
}

export function PitchTextAreaField({
  label,
  description,
  className,
  classNames,
  variant,
  radius,
  ...props
}: HeroTextareaProps) {
  return (
    <PitchFieldShell label={label} description={description} className={className}>
      <HeroTextarea
        {...props}
        variant={variant ?? "bordered"}
        radius={radius ?? "lg"}
        classNames={{
          ...classNames,
          base: cn("w-full", classNames?.base),
          mainWrapper: cn("w-full", classNames?.mainWrapper),
          inputWrapper: cn(
            "border border-slate-200 bg-white/88 px-3 py-3 shadow-none data-[hover=true]:border-slate-300 group-data-[focus=true]:border-slate-200 group-data-[focus=true]:ring-0 group-data-[focus-visible=true]:ring-0",
            classNames?.inputWrapper,
          ),
          input: cn(
            "whitespace-pre-wrap break-all leading-7 text-[rgba(10,15,26,0.86)] outline-none focus:outline-none focus:ring-0 focus-visible:outline-none",
            classNames?.input,
          ),
          label: "hidden",
          description: "hidden",
        }}
      />
    </PitchFieldShell>
  );
}

export function PitchLargeTextAreaField({
  className,
  classNames,
  minRows,
  ...props
}: HeroTextareaProps) {
  return (
    <PitchTextAreaField
      {...props}
      minRows={minRows ?? 22}
      className={cn("flex-1", className)}
      classNames={{
        ...classNames,
        inputWrapper: cn("h-full min-h-[24rem]", classNames?.inputWrapper),
        input: cn(
          "h-full min-h-[24rem] overflow-y-auto whitespace-pre-wrap break-all font-mono text-sm",
          classNames?.input,
        ),
      }}
    />
  );
}
