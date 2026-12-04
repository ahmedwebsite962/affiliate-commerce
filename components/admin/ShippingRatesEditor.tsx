"use client";

import { useState, useTransition } from "react";
import { saveShippingRateAction } from "@/lib/admin/actions/settings";
import { cn } from "@/lib/utils";

export type ShippingRow = { governorate: string; price: number; isActive: boolean };

function Row({ row }: { row: ShippingRow }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <li className="flex flex-wrap items-center gap-2 px-4 py-2">
      <form
        className="flex flex-1 flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const price = Number(String(fd.get("price") ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)));
          if (!Number.isFinite(price)) return setMsg({ ok: false, text: "سعر غير صحيح." });
          start(async () => {
            const res = await saveShippingRateAction({ governorate: row.governorate, priceEgp: price, isActive: fd.get("isActive") === "on" });
            setMsg({ ok: res.ok, text: res.ok ? "✓" : res.message });
          });
        }}
      >
        <span className="w-32 text-sm text-slate-200">{row.governorate}</span>
        <label className="sr-only" htmlFor={`ship-${row.governorate}`}>سعر الشحن لـ {row.governorate}</label>
        <input id={`ship-${row.governorate}`} name="price" inputMode="decimal" defaultValue={row.price / 100} className="h-9 w-24 rounded-lg border border-white/10 bg-ink px-2 text-sm text-white focus:border-azure focus:outline-none" />
        <span className="text-xs text-slate-500">ج.م</span>
        <label className="flex items-center gap-1 text-xs text-slate-400">
          <input type="checkbox" name="isActive" defaultChecked={row.isActive} className="h-4 w-4" /> متاح
        </label>
        <button type="submit" disabled={pending} className="rounded-lg px-2 py-1 text-xs font-bold text-azure hover:text-gold disabled:opacity-40">حفظ</button>
        {msg ? <span role="status" className={cn("text-xs", msg.ok ? "text-success" : "text-danger")}>{msg.text}</span> : null}
      </form>
    </li>
  );
}

export function ShippingRatesEditor({ rows }: { rows: ShippingRow[] }) {
  return (
    <ul className="grid divide-y divide-white/[0.05] rounded-2xl border border-white/[0.07] lg:grid-cols-2 lg:divide-y-0">
      {rows.map((r) => <Row key={r.governorate} row={r} />)}
    </ul>
  );
}
