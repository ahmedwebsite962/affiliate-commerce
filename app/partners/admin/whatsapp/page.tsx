import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { WA_STATUS_LABEL } from "@/lib/domain/whatsapp-status";
import { parseWhatsappRef, whatsappRef } from "@/lib/domain/whatsapp";
import type { WhatsappRequestStatus } from "@/lib/generated/prisma/enums";
import { formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "طلبات واتساب" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });
const TABS: WhatsappRequestStatus[] = ["awaiting_details", "created", "cancelled"];

async function Inbox({ searchParams }: { searchParams: PageProps<"/partners/admin/whatsapp">["searchParams"] }) {
  await requirePermission("whatsapp_manage");
  const sp = await searchParams;
  const status = TABS.includes(sp.status as WhatsappRequestStatus) ? (sp.status as WhatsappRequestStatus) : "awaiting_details";
  const refNumber = typeof sp.ref === "string" ? parseWhatsappRef(sp.ref) : null;
  const [counts, rows] = await Promise.all([
    db().whatsappRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    db().whatsappRequest.findMany({
      where: refNumber ? { number: refNumber } : { status },
      orderBy: { createdAt: status === "awaiting_details" ? "asc" : "desc" },
      take: 200,
      select: {
        id: true, number: true, status: true, createdAt: true,
        product: { select: { name: true } },
        variant: { select: { label: true } },
        affiliate: { select: { code: true, user: { select: { fullName: true } } } },
      },
    }),
  ]);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-1">
          {TABS.map((t) => (
            <li key={t}>
              <Link href={`/admin/whatsapp?status=${t}`} title={`طلبات واتساب: ${WA_STATUS_LABEL[t]}`} aria-current={status === t && !refNumber ? "true" : undefined}
                className={cn("block rounded-xl px-3.5 py-1.5 text-xs font-bold", status === t && !refNumber ? "bg-gold text-ink" : "text-slate-300 hover:text-azure")}>
                {WA_STATUS_LABEL[t]} ({formatNumber(counts.find((c) => c.status === t)?._count._all ?? 0)})
              </Link>
            </li>
          ))}
        </ul>
        <form action="/admin/whatsapp">
          <label htmlFor="wa-ref" className="sr-only">ابحث برقم الطلب</label>
          <Input id="wa-ref" name="ref" dir="ltr" placeholder="WA-123" className="h-10 w-40" defaultValue={typeof sp.ref === "string" ? sp.ref : ""} />
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-surface-2 text-xs text-slate-400">
            <tr>{["الرقم", "المسوّق", "المنتج", "التاريخ", "الحالة"].map((h) => <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3"><Link href={`/admin/whatsapp/${r.id}`} title={`تفاصيل ${whatsappRef(r.number)}`} dir="ltr" className="font-bold text-gold hover:text-azure">{whatsappRef(r.number)}</Link></td>
                <td className="px-4 py-3 text-slate-200">{r.affiliate.user.fullName} <span dir="ltr" className="text-xs text-slate-500">{r.affiliate.code}</span></td>
                <td className="px-4 py-3 text-slate-200">{r.product.name}{r.variant ? ` — ${r.variant.label}` : ""}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-400">{dateFmt.format(r.createdAt)}</td>
                <td className="px-4 py-3 text-slate-300">{WA_STATUS_LABEL[r.status]}</td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">مفيش طلبات.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminWhatsappPage({ searchParams }: PageProps<"/partners/admin/whatsapp">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">طلبات واتساب</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
