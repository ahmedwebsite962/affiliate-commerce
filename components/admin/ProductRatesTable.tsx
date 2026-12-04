"use client";

import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updateProductsAffiliateAction } from "@/lib/admin/actions/products";
import { formatEGPAmount, formatRateBp } from "@/lib/money";
import { cn } from "@/lib/utils";

export type RateRow = {
  id: string;
  name: string;
  thumb: string | null;
  price: number;
  salePrice: number | null;
  isActive: boolean;
  eoHidden: boolean;
  commissionRateBp: number | null;
  affiliateEnabled: boolean;
};

type RunInput = { productIds: string[]; ratePercent?: number | null; affiliateEnabled?: boolean };

/** "15", "15%", "١٥", "12,5", "12٫5" → percent; "" → null (clear); anything else → undefined (invalid). */
function parseRate(v: string): number | null | undefined {
  const t = v
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫,]/g, ".")
    .replace(/[%٪s]/g, "");
  if (t === "") return null;
  if (!/^d+(.d+)?$/.test(t)) return undefined;
  return Math.round(Number(t) * 100) / 100;
}

const inputCls = "h-9 w-20 rounded-lg border border-white/10 bg-ink px-2 text-sm text-white focus:border-azure focus:outline-none";

export function ProductRatesTable({ rows: initialRows, canEdit }: { rows: RateRow[]; canEdit: boolean }) {
  // Local copy, patched from each action's result (no full page reload of 300 rows).
  const [rows, setRows] = useState(initialRows);
  const [source, setSource] = useState(initialRows);
  if (source !== initialRows) {
    // Server sent fresh rows (e.g. after a product sync): take them.
    setSource(initialRows);
    setRows(initialRows);
  }
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkRate, setBulkRate] = useState("");
  const [filter, setFilter] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? rows.filter((r) => r.name.toLowerCase().includes(f)) : rows;
  }, [rows, filter]);

  const run = (input: RunInput, opts?: { clearSelection?: boolean }) =>
    start(async () => {
      try {
        const res = await updateProductsAffiliateAction(input);
        if (!res.ok) return setMsg({ ok: false, text: res.message });
        const byId = new Map(res.products.map((u) => [u.id, u]));
        setRows((prev) => prev.map((r) => {
          const u = byId.get(r.id);
          return u ? { ...r, commissionRateBp: u.commissionRateBp, affiliateEnabled: u.affiliateEnabled } : r;
        }));
        if (opts?.clearSelection) {
          setSelected(new Set());
          setBulkRate("");
        }
        setMsg({ ok: true, text: res.message });
      } catch {
        setMsg({ ok: false, text: "حصلت مشكلة في الحفظ، حاول تاني." });
      }
    });

  const toggleAll = () =>
    setSelected((s) => (s.size === visible.length ? new Set() : new Set(visible.map((r) => r.id))));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="rates-filter" className="sr-only">فلترة المنتجات</label>
        <input id="rates-filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="فلترة بالاسم" className="h-10 w-60 rounded-xl border border-white/10 bg-ink px-3 text-sm text-white" />
        {canEdit && selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gold/30 bg-gold/5 px-3 py-1.5 text-xs text-slate-200">
            <span>{selected.size} محدد</span>
            <label htmlFor="bulk-rate" className="sr-only">نسبة العمولة</label>
            <input id="bulk-rate" value={bulkRate} onChange={(e) => setBulkRate(e.target.value)} placeholder="%" inputMode="decimal" className={inputCls} />
            <Button size="sm" disabled={pending} onClick={() => {
              const r = parseRate(bulkRate);
              if (r === undefined) return setMsg({ ok: false, text: "نسبة غير صحيحة." });
              run({ productIds: [...selected], ratePercent: r }, { clearSelection: true });
            }}>تطبيق النسبة</Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run({ productIds: [...selected], affiliateEnabled: true }, { clearSelection: true })}>تفعيل للمسوّقين</Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => run({ productIds: [...selected], affiliateEnabled: false }, { clearSelection: true })}>إيقاف</Button>
          </div>
        ) : null}
        {msg ? <p role="status" className={cn("text-xs", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p> : null}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
        <table className="w-full min-w-[820px] text-sm">
          <caption className="sr-only">المنتجات والعمولات</caption>
          <thead className="bg-surface-2 text-xs text-slate-400">
            <tr>
              {canEdit ? (
                <th scope="col" className="w-10 px-3 py-3">
                  <input type="checkbox" aria-label="تحديد الكل" checked={selected.size > 0 && selected.size === visible.length} onChange={toggleAll} />
                </th>
              ) : null}
              <th scope="col" className="px-4 py-3 text-start font-semibold">المنتج</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">السعر</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">الحالة</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">العمولة</th>
              <th scope="col" className="px-4 py-3 text-start font-semibold">للمسوّقين</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {visible.map((p) => (
              <tr key={p.id} className={p.isActive ? "" : "opacity-50"}>
                {canEdit ? (
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label={`تحديد ${p.name}`}
                      checked={selected.has(p.id)}
                      onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })}
                    />
                  </td>
                ) : null}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {p.thumb ? <Image src={p.thumb} alt={p.name} title={p.name} fill sizes="40px" className="object-cover" /> : null}
                    </span>
                    <span className="line-clamp-1 max-w-md text-slate-200">{p.name}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-200">
                  {formatEGPAmount(p.salePrice ?? p.price)} ج.م
                  {p.salePrice !== null ? <span className="ms-2 text-xs text-slate-500 line-through">{formatEGPAmount(p.price)}</span> : null}
                </td>
                <td className="px-4 py-3 text-xs">
                  {!p.isActive ? <span className="text-slate-500">محذوف</span> : p.eoHidden ? <span className="text-warning">مخفي في EasyOrders</span> : <span className="text-success">ظاهر</span>}
                </td>
                <RateCells key={p.commissionRateBp ?? "none"} p={p} canEdit={canEdit} pending={pending} run={run} parseRate={parseRate} onError={(text) => setMsg({ ok: false, text })} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


/** Rate input + affiliate switch. The switch saves a typed (unsaved) rate and enables in one step. */
function RateCells({
  p, canEdit, pending, run, parseRate, onError,
}: {
  p: RateRow;
  canEdit: boolean;
  pending: boolean;
  run: (input: RunInput) => void;
  parseRate: (v: string) => number | null | undefined;
  onError: (text: string) => void;
}) {
  const saved = p.commissionRateBp !== null ? String(p.commissionRateBp / 100) : "";
  const [rateText, setRateText] = useState(saved);
  const typed = parseRate(rateText);
  const savedPercent = p.commissionRateBp !== null ? p.commissionRateBp / 100 : null;
  const dirty = typed !== savedPercent;
  const effectiveRate = dirty ? typed : savedPercent;
  const canEnable = typeof effectiveRate === "number";

  if (!canEdit) {
    return (
      <>
        <td className="px-4 py-3">
          {p.commissionRateBp !== null ? <span className="text-slate-300">{formatRateBp(p.commissionRateBp)}</span> : <span className="text-slate-500">غير محددة</span>}
        </td>
        <td className="px-4 py-3">
          {p.affiliateEnabled ? <span className="text-success">متاح</span> : <span className="text-slate-500">مش متاح</span>}
        </td>
      </>
    );
  }

  return (
    <>
      <td className="px-4 py-3">
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed === undefined) return onError("نسبة غير صحيحة.");
            run({ productIds: [p.id], ratePercent: typed });
          }}
        >
          <label htmlFor={`rate-${p.id}`} className="sr-only">نسبة عمولة {p.name}</label>
          <input id={`rate-${p.id}`} name="rate" value={rateText} onChange={(e) => setRateText(e.target.value)} placeholder="—" inputMode="decimal" className={inputCls} />
          <span className="text-xs text-slate-500">%</span>
          <button
            type="submit"
            disabled={pending || !dirty}
            className={cn("rounded-lg px-2 py-1 text-xs font-bold disabled:opacity-40", dirty ? "bg-gold/15 text-gold" : "text-azure")}
          >
            حفظ
          </button>
        </form>
      </td>
      <td className="px-4 py-3">
        <button
          type="button"
          role="switch"
          aria-checked={p.affiliateEnabled}
          aria-label={`إتاحة ${p.name} للمسوّقين`}
          disabled={pending || (!p.affiliateEnabled && !canEnable)}
          title={!p.affiliateEnabled && !canEnable ? "اكتب نسبة العمولة الأول" : undefined}
          onClick={() => {
            if (p.affiliateEnabled) return run({ productIds: [p.id], affiliateEnabled: false });
            if (typeof effectiveRate !== "number") return onError("اكتب نسبة العمولة الأول.");
            run(dirty ? { productIds: [p.id], ratePercent: effectiveRate, affiliateEnabled: true } : { productIds: [p.id], affiliateEnabled: true });
          }}
          className={cn("relative h-6 w-11 rounded-full transition-colors disabled:opacity-40", p.affiliateEnabled ? "bg-success" : "bg-white/15")}
        >
          <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", p.affiliateEnabled ? "start-[1.375rem]" : "start-0.5")} />
        </button>
      </td>
    </>
  );
}
