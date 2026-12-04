"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  approveCommissionAction,
  cancelCommissionAction,
  ledgerAdjustmentAction,
  payPayoutAction,
  rejectPayoutAction,
  reviewPayoutAction,
} from "@/lib/admin/actions/finance";
import type { AdminActionResult } from "@/lib/admin/actions/affiliates";
import { cn } from "@/lib/utils";

const inputCls = "h-9 rounded-lg border border-white/10 bg-ink px-2 text-sm text-white focus:border-azure focus:outline-none";

function Msg({ res }: { res: AdminActionResult | null }) {
  if (!res) return null;
  return <p role="status" className={cn("text-xs", res.ok ? "text-success" : "text-danger")}>{res.ok ? (res.message ?? "تم.") : res.message}</p>;
}

/** Review / pay (ref + optional receipt) / reject (reason) for one open payout request. */
export function PayoutActions({ id, status }: { id: string; status: "requested" | "under_review" }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<AdminActionResult | null>(null);
  const [mode, setMode] = useState<"none" | "pay" | "reject">("none");
  const run = (fn: () => Promise<AdminActionResult>) => start(async () => setRes(await fn()));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "requested" ? (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => reviewPayoutAction(id))}>قيد المراجعة</Button>
        ) : null}
        <Button size="sm" disabled={pending} onClick={() => setMode(mode === "pay" ? "none" : "pay")}>تم التحويل</Button>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => setMode(mode === "reject" ? "none" : "reject")}>رفض</Button>
      </div>
      {mode === "pay" ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("id", id);
            run(() => payPayoutAction(fd));
          }}
        >
          <label className="sr-only" htmlFor={`ref-${id}`}>رقم العملية</label>
          <input id={`ref-${id}`} name="transferRef" placeholder="رقم العملية / المرجع" required className={cn(inputCls, "w-52")} dir="ltr" />
          <label className="text-xs text-slate-400" htmlFor={`receipt-${id}`}>إيصال (اختياري)</label>
          <input id={`receipt-${id}`} name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="max-w-56 text-xs text-slate-300" />
          <Button type="submit" size="sm" disabled={pending}>{pending ? "جاري الحفظ…" : "تأكيد التحويل"}</Button>
        </form>
      ) : null}
      {mode === "reject" ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
            run(() => rejectPayoutAction({ id, reason }));
          }}
        >
          <label className="sr-only" htmlFor={`reason-${id}`}>سبب الرفض</label>
          <input id={`reason-${id}`} name="reason" placeholder="سبب الرفض (المسوّق هيشوفه)" required className={cn(inputCls, "w-72")} />
          <Button type="submit" size="sm" variant="danger" disabled={pending}>تأكيد الرفض</Button>
        </form>
      ) : null}
      <Msg res={res} />
    </div>
  );
}

/** Approve a holding commission, or cancel/reverse one with a reason. */
export function CommissionActions({ id, status }: { id: string; status: "pending" | "holding" | "approved" }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<AdminActionResult | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const run = (fn: () => Promise<AdminActionResult>) => start(async () => setRes(await fn()));
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        {status === "holding" ? (
          <Button size="sm" disabled={pending} onClick={() => run(() => approveCommissionAction(id))}>اعتماد</Button>
        ) : null}
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => setCancelling((v) => !v)}>
          {status === "approved" ? "خصم" : "إلغاء"}
        </Button>
      </div>
      {cancelling ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
            run(() => cancelCommissionAction({ id, reason }));
          }}
        >
          <label className="sr-only" htmlFor={`creason-${id}`}>السبب</label>
          <input id={`creason-${id}`} name="reason" placeholder="السبب" required className={cn(inputCls, "w-56")} />
          <Button type="submit" size="sm" variant="danger" disabled={pending}>تأكيد</Button>
        </form>
      ) : null}
      <Msg res={res} />
    </div>
  );
}

/** Owner bonus (+) / correction (−) on an affiliate's wallet. */
export function AdjustmentForm({ affiliates }: { affiliates: { id: string; label: string }[] }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<AdminActionResult | null>(null);
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const form = e.currentTarget;
        start(async () => {
          const r = await ledgerAdjustmentAction({ affiliateId: fd.get("affiliateId"), amount: String(fd.get("amount") ?? ""), reason: fd.get("reason") });
          if (r.ok) form.reset();
          setRes(r);
        });
      }}
    >
      <label className="space-y-1 text-xs text-slate-400">
        <span className="block">المسوّق</span>
        <select name="affiliateId" required className={cn(inputCls, "w-64")} defaultValue="">
          <option value="" disabled>اختار</option>
          {affiliates.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-xs text-slate-400">
        <span className="block">المبلغ (جنيه، بالسالب للخصم)</span>
        <input name="amount" required dir="ltr" placeholder="50 أو -50" className={cn(inputCls, "w-36")} />
      </label>
      <label className="space-y-1 text-xs text-slate-400">
        <span className="block">السبب (المسوّق هيشوفه)</span>
        <input name="reason" required className={cn(inputCls, "w-72")} />
      </label>
      <Button type="submit" size="sm" disabled={pending}>{pending ? "جاري الحفظ…" : "تسجيل التسوية"}</Button>
      <div className="w-full"><Msg res={res} /></div>
    </form>
  );
}
