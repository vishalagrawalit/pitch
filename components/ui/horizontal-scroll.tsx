"use client";

import type { ReactNode, WheelEvent } from "react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type PitchHorizontalScrollProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  step?: number;
};

export function PitchHorizontalScroll({
  children,
  className,
  contentClassName,
  step = 320,
}: PitchHorizontalScrollProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const resizeObserver = new ResizeObserver(() => undefined);
    resizeObserver.observe(element);

    return () => resizeObserver.disconnect();
  }, []);

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    const element = containerRef.current;
    if (!element) return;

    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      return;
    }

    event.preventDefault();
    element.scrollBy({ left: event.deltaY, behavior: "auto" });
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div
        ref={containerRef}
        className="overflow-x-auto px-1 pb-3 [scrollbar-width:thin]"
        onWheel={handleWheel}
      >
        <div className={cn("flex min-w-max gap-4 py-1 pr-3", contentClassName)}>{children}</div>
      </div>
    </div>
  );
}
