"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { syncNowAction, type SyncActionState } from "@/app/partners/admin/products/actions";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/money";

export function SyncNowButton() {
  const [state, action, pending] = useActionState<SyncActionState>(syncNowAction, { status: "idle" });
  return (
    <form action={action} className="flex flex-col items-start gap-2 sm:items-end">
      <Button type="submit" disabled={pending}>
        <RefreshCw className={pending ? "animate-spin" : undefined} />
        {pending ? "جاري المزامنة…" : "مزامنة الآن"}
      </Button>
      <p role="status" aria-live="polite" className="text-xs text-slate-400">
        {state.status === "succeeded" &&
          `تمت المزامنة: ${formatNumber(state.stats.products)} منتج، ${formatNumber(state.stats.productsCreated)} جديد، ${formatNumber(state.stats.productsUpdated)} متحدّث${
            state.stats.detailsPending ? `، ${formatNumber(state.stats.detailsPending)} تفاصيل متبقية (اضغط تاني)` : ""
          }`}
        {state.status === "skipped" && "في مزامنة شغالة دلوقتي، استنى شوية وحاول تاني."}
        {state.status === "failed" && <span className="text-danger">{state.error}</span>}
      </p>
    </form>
  );
}
