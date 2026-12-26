import { ArrowUpLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const DESIGNER_NAME = "Amr Salem";
const DESIGNER_URL = "https://amrsalm.com/ar";

/** Site-wide designer credit, shown in the store and partners footers. */
export function DesignerCredit({ className }: { className?: string }) {
  return (
    <a
      href={DESIGNER_URL}
      target="_blank"
      rel="noopener"
      title={`${DESIGNER_NAME} — تصميم وتطوير مواقع ومتاجر إلكترونية`}
      className={cn(
        "group inline-flex items-center gap-2 rounded-full border border-gold/20 bg-gold/[0.04] px-4 py-1.5 text-xs text-slate-400 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-gold/[0.08] hover:text-slate-200 hover:shadow-[0_0_24px_rgba(245,189,2,0.15)]",
        className,
      )}
    >
      <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-gold transition-transform duration-300 group-hover:rotate-12" />
      <span>صُمّم وطُوِّر بشغف بواسطة</span>
      <span dir="ltr" className="gold-text font-extrabold tracking-wide">
        {DESIGNER_NAME}
      </span>
      <ArrowUpLeft
        aria-hidden="true"
        className="h-3.5 w-3.5 text-gold/70 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </a>
  );
}
