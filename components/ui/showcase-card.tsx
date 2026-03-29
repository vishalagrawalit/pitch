"use client";

import type { ReactNode } from "react";
import { Card, CardBody, type CardProps } from "@heroui/react";

import { cn } from "@/lib/utils";

type ShowcaseCardProps = CardProps & {
  children: ReactNode;
};

export function ShowcaseCard({
  children,
  className,
  ...props
}: ShowcaseCardProps) {
  return (
    <Card
      {...props}
      className={cn(
        "isolate overflow-hidden rounded-[1.75rem] border border-white/60 bg-[rgba(255,255,255,0.68)] backdrop-blur-2xl",
        className,
      )}
      style={{
        boxShadow:
          "0 18px 60px rgba(77,166,255,0.08), inset 0 1px 0 rgba(255,255,255,0.72)",
        ...(props.style ?? {}),
      }}
    >
      {children}
    </Card>
  );
}

export function ShowcaseCardMedia({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative z-0 h-36 overflow-hidden bg-[linear-gradient(135deg,#EAF4FF_0%,rgba(77,166,255,0.3)_100%)]",
        className,
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.9),transparent_24%),radial-gradient(circle_at_80%_20%,rgba(77,166,255,0.12),transparent_22%)]" />
      {children ? <div className="relative z-10 h-full">{children}</div> : null}
    </div>
  );
}

export function ShowcaseCardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <CardBody className={cn("relative z-10 gap-4 p-6", className)}>{children}</CardBody>;
}
