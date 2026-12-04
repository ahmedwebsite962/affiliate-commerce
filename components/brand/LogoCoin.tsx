import { cn } from "@/lib/utils";

export function LogoCoin({ className, spin = true }: { className?: string; spin?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("logo-coin", className)}>
      <div className="logo-coin-body" style={spin ? undefined : { animation: "none" }}>
        <div className="logo-coin-edge" />
        <div className="logo-coin-face" />
        <div className="logo-coin-face" data-back="" />
      </div>
    </div>
  );
}
