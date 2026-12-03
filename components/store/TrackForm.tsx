"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, PackageSearch, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { trackOrderAction, type TrackResult } from "@/lib/orders/track";
import { formatEGPAmount, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" });

export function TrackForm() {
  const [result, setResult] = useState<TrackResult | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      setResult(await trackOrderAction({ phone: String(fd.get("phone") ?? ""), orderNumber: String(fd.get("orderNumber") ?? "") }));
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field id="phone" label="رقم الموبايل اللي طلبت بيه">
          <Input id="phone" name="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="01xxxxxxxxx" required />
        </Field>
        <Field id="orderNumber" label="رقم الطلب">
          <Input id="orderNumber" name="orderNumber" dir="ltr" required />
        </Field>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <PackageSearch aria-hidden="true" className="h-4 w-4" />}
          تتبّع
        </Button>
      </form>

      <div aria-live="polite">
        {result && !result.ok ? (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
            {result.message}
          </p>
        ) : null}
        {result?.ok ? (
          <section className="space-y-5 rounded-2xl border border-gold/25 bg-surface-2 p-5" aria-label="حالة الطلب">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-extrabold text-white">
                طلب رقم <span dir="ltr" className="text-gold">{result.orderNumber}</span>
              </h2>
              <span className="text-xs text-slate-400">{dateFmt.format(new Date(result.createdAt))}</span>
            </div>
            {result.terminal ? (
              <p className="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm font-bold text-danger">
                <XCircle aria-hidden="true" className="h-5 w-5" /> حالة الطلب: {result.stageLabel}
              </p>
            ) : (
              <ol className="grid grid-cols-4 gap-2">
                {result.steps.map((label, i) => {
                  const done = i <= result.stepIndex;
                  return (
                    <li key={label} className="flex flex-col items-center gap-2 text-center" aria-current={i === result.stepIndex ? "step" : undefined}>
                      <span className={cn("flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold", done ? "border-gold bg-gold text-ink" : "border-white/15 text-slate-500")}>
                        {done ? <Check aria-hidden="true" className="h-4 w-4" /> : formatNumber(i + 1)}
                      </span>
                      <span className={cn("text-xs font-semibold", done ? "text-white" : "text-slate-500")}>{label}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            <ul className="divide-y divide-white/5 text-sm">
              {result.items.map((it, i) => (
                <li key={i} className="py-2 text-slate-200">
                  {it.name}
                  {it.variantLabel ? ` — ${it.variantLabel}` : ""} × {formatNumber(it.qty)}
                </li>
              ))}
            </ul>
            <p className="text-sm text-slate-300">
              الإجمالي: <span className="font-black text-gold">{formatEGPAmount(result.total)} ج.م</span>
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
