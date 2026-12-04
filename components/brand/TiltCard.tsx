"use client";

import type { ReactNode } from "react";
import { useTilt } from "@/lib/hooks/use-tilt";
import { cn } from "@/lib/utils";

export function TiltCard({ className, children }: { className?: string; children: ReactNode }) {
  const tilt = useTilt<HTMLDivElement>();
  return (
    <div {...tilt} className={cn("tilt relative overflow-hidden", className)}>
      <div aria-hidden="true" className="tilt-glare pointer-events-none absolute inset-0" />
      {children}
    </div>
  );
}
