import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LinkExistingOrderForm } from "@/components/admin/LinkExistingOrderForm";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { SOURCE_LABEL } from "@/lib/affiliates/profile";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { STAGE_LABEL } from "@/lib/domain/orders";
import type { OrderSource } from "@/lib/generated/prisma/enums";
import { formatEGPAmount, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "الطلبات" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });
const SOURCES: OrderSource[] = ["direct", "link", "whatsapp", "affiliate_order", "manual_link"];

async function Orders({ searchParams }: { searchParams: PageProps<"/partners/admin/orders">["searchParams"] }) {
  const viewer = await requirePermission("orders_view");
  const sp = await searchParams;
  const source = SOURCES.includes(sp.source as OrderSource) ? (sp.source as OrderSource) : null;
  const [counts, rows] = await Promise.all([
    db().order.groupBy({ by: ["source"], _count: { _all: true } }),
    db().order.findMany({
      where: source ? { source } : {},
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, eoOrderNumber: true, createdAt: true, source: true, stage: true, customerName: true, customerPhone: true,
        governorate: true, total: true, fraudFlags: true,
        affiliate: { select: { id: true, code: true } },
        items: { select: { productName: true, qty: true, commissionAmount: true, markupAmount: true } },
      },
    }),
  ]);
  const total = counts.reduce((n, c) => n + c._count._all, 0);
  return (
    <>
      {hasPermission(viewer, "orders_link") ? <div className="mb-6"><LinkExistingOrderForm /></div> : null}
      <ul className="mb-4 flex flex-wrap gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-1">
        {[null, ...SOURCES].map((s) => (
          <li key={s ?? "all"}>
            <Link href={s ? `/admin/orders?source=${s}` : "/admin/orders"} title={s ? `طلبات ${SOURCE_LABEL[s]}` : "كل الطلبات"} aria-current={source === s ? "true" : undefined}
              className={cn("block rounded-xl px-3.5 py-1.5 text-xs font-bold", source === s ? "bg-gold text-ink" : "text-slate-300 hover:text-azure")}>
              {s ? SOURCE_LABEL[s] : "الكل"} ({formatNumber(s ? (counts.find((c) => c.source === s)?._count._all ?? 0) : total)})
            </Link>
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-surface-2 text-xs text-slate-400">
            <tr>{["الطلب", "التاريخ", "المصدر", "المسوّق", "العميل", "المنتجات", "الإجمالي", "الحالة", "أرباح المسوّق"].map((h) => <th key={h} scope="col" className="px-3 py-3 text-start font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((o) => {
              const earning = o.items.reduce((s, i) => s + i.commissionAmount + i.markupAmount, 0);
              return (
                <tr key={o.id}>
                  <td className="px-3 py-3 font-bold text-white" dir="ltr">
                    {o.eoOrderNumber ?? o.id.slice(0, 8)}
                    {o.fraudFlags.length ? <span title="علامة احتيال" className="ms-1 text-danger">⚑</span> : null}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-400">{dateFmt.format(o.createdAt)}</td>
                  <td className="px-3 py-3 text-slate-300">{SOURCE_LABEL[o.source]}</td>
                  <td className="px-3 py-3">{o.affiliate ? <Link href={`/admin/affiliates/${o.affiliate.id}`} title="ملف المسوّق" dir="ltr" className="text-gold hover:text-azure">{o.affiliate.code}</Link> : <span className="text-slate-500">—</span>}</td>
                  <td className="px-3 py-3 text-slate-200">{o.customerName}<p className="text-xs text-slate-500" dir="ltr">{o.customerPhone}</p></td>
                  <td className="max-w-xs px-3 py-3 text-slate-300"><span className="line-clamp-2">{o.items.map((i) => `${i.productName} × ${i.qty}`).join("، ")}</span></td>
                  <td className="whitespace-nowrap px-3 py-3 text-white">{formatEGPAmount(o.total)} ج.م</td>
                  <td className="px-3 py-3 text-slate-300">{STAGE_LABEL[o.stage]}<p className="text-xs text-slate-500">{o.governorate}</p></td>
                  <td className="whitespace-nowrap px-3 py-3 text-gold">{o.affiliate ? `${formatEGPAmount(earning)} ج.م` : "—"}</td>
                </tr>
              );
            })}
            {rows.length === 0 ? <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">مفيش طلبات.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminOrdersPage({ searchParams }: PageProps<"/partners/admin/orders">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">الطلبات</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
