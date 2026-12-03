import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { STAGE_LABEL } from "@/lib/domain/orders";
import { WA_STATUS_LABEL } from "@/lib/domain/whatsapp-status";
import { whatsappRef } from "@/lib/domain/whatsapp";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "طلبات واتساب" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });

async function Requests() {
  const { affiliate } = await requireActiveAffiliate();
  const rows = await db().whatsappRequest.findMany({
    where: { affiliateId: affiliate.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true, number: true, status: true, cancelReason: true, createdAt: true,
      product: { select: { name: true } },
      variant: { select: { label: true } },
      order: { select: { eoOrderNumber: true, stage: true } },
    },
  });
  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-10 text-center text-sm text-slate-400">
        لسه معملتش طلبات واتساب. من{" "}
        <Link href="/catalog" title="الكتالوج" className="font-bold text-gold underline">الكتالوج</Link>{" "}
        دوس &quot;اطلب عبر واتساب&quot; على أي منتج.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-surface-2 text-xs text-slate-400">
          <tr>
            {["الرقم", "المنتج", "التاريخ", "حالة الطلب", "تفاصيل"].map((h) => (
              <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3 font-bold text-gold" dir="ltr">{whatsappRef(r.number)}</td>
              <td className="px-4 py-3 text-slate-200">
                {r.product.name}
                {r.variant ? <span className="text-slate-400"> — {r.variant.label}</span> : null}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-400">{dateFmt.format(r.createdAt)}</td>
              <td className={cn("px-4 py-3 font-semibold", r.status === "created" ? "text-success" : r.status === "cancelled" ? "text-danger" : "text-warning")}>
                {WA_STATUS_LABEL[r.status]}
              </td>
              <td className="px-4 py-3 text-xs text-slate-400">
                {r.order ? (
                  <>
                    طلب <span dir="ltr" className="font-bold text-white">{r.order.eoOrderNumber ?? "—"}</span> • {STAGE_LABEL[r.order.stage]}
                  </>
                ) : r.cancelReason ? (
                  r.cancelReason
                ) : (
                  "ابعت بيانات العميل وسعر البيع على واتساب"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function WhatsappRequestsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">طلبات واتساب</h1>
      <p className="mb-6 mt-1 text-sm text-slate-400">
        بعد ما تعمل الطلب، ابعت للإدارة على واتساب بيانات العميل وسعر البيع اللي اتفقت عليه. الزيادة على سعر المتجر كلها ليك فوق العمولة.
      </p>
      <Suspense fallback={<PanelSkeleton />}>
        <Requests />
      </Suspense>
    </main>
  );
}
