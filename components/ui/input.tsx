import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "h-12 w-full rounded-xl border border-white/10 bg-ink/90 px-4 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-azure focus:outline-none aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(fieldClass, "appearance-none", className)} {...props} />;
}
