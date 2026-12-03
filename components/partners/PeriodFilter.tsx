import Link from "next/link";
import { PERIOD_LABEL, type Period } from "@/lib/domain/period";
import { cn } from "@/lib/utils";

/** Server-rendered period switcher (plain links + a GET form for custom dates). */
export function PeriodFilter({
  basePath,
  period,
  from,
  to,
}: {
  basePath: string;
  period: Period;
  from?: string;
  to?: string;
}) {
  const presets: Period[] = ["today", "week", "month", "all"];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ul className="flex flex-wrap gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-1" aria-label="الفترة">
        {presets.map((p) => (
          <li key={p}>
            <Link
              href={`${basePath}?period=${p}`}
              title={PERIOD_LABEL[p]}
              aria-current={period === p ? "true" : undefined}
              className={cn(
                "block rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors",
                period === p ? "bg-gold text-ink" : "text-slate-300 hover:text-azure",
              )}
            >
              {PERIOD_LABEL[p]}
            </Link>
          </li>
        ))}
      </ul>
      <form action={basePath} className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
        <input type="hidden" name="period" value="custom" />
        <label htmlFor="period-from">من</label>
        <input id="period-from" type="date" name="from" defaultValue={period === "custom" ? from : undefined} className="h-8 rounded-lg border border-white/10 bg-ink px-2 text-slate-200" />
        <label htmlFor="period-to">إلى</label>
        <input id="period-to" type="date" name="to" defaultValue={period === "custom" ? to : undefined} className="h-8 rounded-lg border border-white/10 bg-ink px-2 text-slate-200" />
        <button type="submit" className={cn("h-8 rounded-lg border px-3 font-bold", period === "custom" ? "border-gold bg-gold/15 text-gold" : "border-white/10 text-slate-300 hover:text-azure")}>
          عرض
        </button>
      </form>
    </div>
  );
}
