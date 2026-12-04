"use client";

import { useState, useTransition } from "react";
import { saveStatusMappingAction } from "@/lib/admin/actions/settings";
import { STAGE_LABEL } from "@/lib/domain/orders";
import type { OrderStage } from "@/lib/generated/prisma/enums";
import { cn } from "@/lib/utils";

export type MappingRow = { eoStatus: string; stage: OrderStage; label: string; unmapped?: boolean };

const STAGES: OrderStage[] = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled", "refused", "returned"];
const STAGE_HINT: Record<OrderStage, string> = {
  new: "جديد", confirmed: "مؤكد", preparing: "تجهيز", shipped: "شحن", delivered: "تسليم (العمولة تتأكد)",
  cancelled: "ملغي (العمولة تتلغي)", refused: "رفض استلام (العمولة تتلغي)", returned: "مرتجع (العمولة تتلغي)",
};
const sel = "h-9 rounded-lg border border-white/10 bg-ink px-2 text-sm text-white focus:border-azure focus:outline-none";

function Row({ row }: { row: MappingRow }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <tr className={row.unmapped ? "bg-warning/5" : ""}>
      <td className="px-4 py-2 font-mono text-xs text-slate-300" dir="ltr">{row.eoStatus}{row.unmapped ? <span className="ms-2 text-warning">جديدة</span> : null}</td>
      <td className="px-4 py-2" colSpan={3}>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            start(async () => {
              const res = await saveStatusMappingAction({ eoStatus: row.eoStatus, stage: fd.get("stage"), label: fd.get("label") });
              setMsg({ ok: res.ok, text: res.message ?? "" });
            });
          }}
        >
          <label className="sr-only" htmlFor={`label-${row.eoStatus}`}>الاسم العربي لـ {row.eoStatus}</label>
          <input id={`label-${row.eoStatus}`} name="label" defaultValue={row.label} className={cn(sel, "w-56")} />
          <label className="sr-only" htmlFor={`stage-${row.eoStatus}`}>المرحلة عندنا</label>
          <select id={`stage-${row.eoStatus}`} name="stage" defaultValue={row.stage} className={sel}>
            {STAGES.map((s) => <option key={s} value={s}>{STAGE_HINT[s]} — {STAGE_LABEL[s]}</option>)}
          </select>
          <button type="submit" disabled={pending} className="rounded-lg px-3 py-1 text-xs font-bold text-azure hover:text-gold disabled:opacity-40">حفظ</button>
          {msg ? <span role="status" className={cn("text-xs", msg.ok ? "text-success" : "text-danger")}>{msg.text}</span> : null}
        </form>
      </td>
    </tr>
  );
}

export function StatusMappingsEditor({ rows }: { rows: MappingRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
      <table className="w-full min-w-[640px] text-sm">
        <caption className="sr-only">ربط حالات EasyOrders بمراحل الطلب</caption>
        <thead className="bg-surface-2 text-xs text-slate-400">
          <tr>
            <th scope="col" className="px-4 py-3 text-start font-semibold">حالة EasyOrders</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold" colSpan={3}>الاسم والمرحلة عندنا</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((r) => <Row key={r.eoStatus} row={r} />)}
        </tbody>
      </table>
    </div>
  );
}
