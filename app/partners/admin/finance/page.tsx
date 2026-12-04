import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdjustmentForm, CommissionActions } from "@/components/admin/FinanceActions";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { COMMISSION_STATUS_LABEL } from "@/lib/domain/commission";
import { OPEN_PAYOUT_STATUSES } from "@/lib/domain/payout";
import type { CommissionStatus, FraudFlag } from "@/lib/generated/prisma/enums";
import { formatEGP, formatNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "المالية والعمولات", robots: { index: false, follow: false } };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeZone: "Africa/Cairo" });
const FLAG_LABEL: Record<FraudFlag, string> = {
  self_purchase: "شراء لنفسه",
  duplicate_phone_same_day: "نفس الرقم طلب أكتر من مرة في اليوم",
};

function Card({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} title={label} className="block rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 hover:border-azure">{body}</Link>
  ) : (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">{body}</div>
  );
}

async function Finance() {
  await requireOwner();
  const [owed, byStatus, openPayouts, paidOut, review, recent, affiliates, webhookFailed] = await Promise.all([
    db().ledgerEntry.aggregate({ _sum: { amount: true } }),
    db().commission.groupBy({ by: ["status"], _sum: { amount: true }, _count: true }),
    db().payoutRequest.aggregate({ where: { status: { in: [...OPEN_PAYOUT_STATUSES] } }, _sum: { amount: true }, _count: true }),
    db().payoutRequest.aggregate({ where: { status: "paid" }, _sum: { amount: true } }),
    db().commission.findMany({
      where: { status: "holding" },
      orderBy: { eligibleAt: "asc" },
      take: 50,
      select: {
        id: true, amount: true, eligibleAt: true, statusReason: true,
        order: { select: { eoOrderNumber: true, fraudFlags: true, customerName: true } },
        affiliate: { select: { code: true, user: { select: { fullName: true } } } },
      },
    }),
    db().commission.findMany({
      where: { status: { in: ["pending", "approved"] } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true, amount: true, status: true, createdAt: true,
        order: { select: { eoOrderNumber: true, eoStatus: true } },
        affiliate: { select: { code: true, user: { select: { fullName: true } } } },
      },
    }),
    db().affiliate.findMany({ where: { status: { in: ["active", "suspended"] } }, orderBy: { createdAt: "asc" }, select: { id: true, code: true, user: { select: { fullName: true } } } }),
    db().webhookEvent.count({ where: { status: "failed" } }),
  ]);
  const sum = (s: CommissionStatus) => byStatus.find((r) => r.status === s)?._sum.amount ?? 0;
  const count = (s: CommissionStatus) => byStatus.find((r) => r.status === s)?._count ?? 0;

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="أرصدة المسوّقين المتاحة للسحب" value={formatEGP(owed._sum.amount ?? 0)} hint="مجموع المحافظ (بعد خصم طلبات السحب)" />
        <Card label="طلبات سحب مفتوحة" value={formatEGP(openPayouts._sum.amount ?? 0)} hint={`${formatNumber(openPayouts._count)} طلب`} href="/admin/payouts" />
        <Card label="عمولات معلّقة (طلبات لسه ما اتسلّمتش)" value={formatEGP(sum("pending"))} hint={`${formatNumber(count("pending"))} عمولة`} />
        <Card label="اتحوّل للمسوّقين" value={formatEGP(paidOut._sum.amount ?? 0)} />
      </div>
      {webhookFailed > 0 ? (
        <p className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          فيه {formatNumber(webhookFailed)} إشعار من EasyOrders فشل في المعالجة. هيتعاد أوتوماتيك كل نص ساعة.
        </p>
      ) : null}

      <section aria-labelledby="review-title" className="space-y-3">
        <h2 id="review-title" className="text-lg font-extrabold text-white">عمولات محتاجة مراجعتك ({formatNumber(review.length)})</h2>
        <p className="text-xs text-slate-400">طلبات متسلّمة بس عليها علامة احتيال، أو لسه في فترة المرتجع. اعتمدها عشان تنزل في رصيد المسوّق، أو الغيها.</p>
        {review.length ? (
          <ul className="space-y-2">
            {review.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm">
                <div className="min-w-56 flex-1 space-y-1">
                  <p className="font-bold text-white">{formatEGP(c.amount)} • طلب <span dir="ltr">#{c.order.eoOrderNumber ?? "—"}</span></p>
                  <p className="text-xs text-slate-400">{c.affiliate.user.fullName} (<span dir="ltr">{c.affiliate.code}</span>) • العميل: {c.order.customerName}</p>
                  <p className="text-xs text-warning">
                    {c.order.fraudFlags.length ? c.order.fraudFlags.map((f) => FLAG_LABEL[f]).join(" • ") : `متاحة تلقائي يوم ${c.eligibleAt ? dateFmt.format(c.eligibleAt) : "—"}`}
                  </p>
                </div>
                <CommissionActions id={c.id} status="holding" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">مفيش حاجة محتاجة مراجعة.</p>
        )}
      </section>

      <section aria-labelledby="recent-title" className="space-y-3">
        <h2 id="recent-title" className="text-lg font-extrabold text-white">آخر العمولات</h2>
        {recent.length ? (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">آخر العمولات</caption>
              <thead className="bg-surface-2 text-xs text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">الطلب</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">المسوّق</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">المبلغ</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">الحالة</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recent.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-slate-200"><span dir="ltr">#{c.order.eoOrderNumber ?? "—"}</span> <span className="text-xs text-slate-500">{dateFmt.format(c.createdAt)}</span></td>
                    <td className="px-4 py-3 text-slate-300">{c.affiliate.user.fullName}</td>
                    <td className="px-4 py-3 font-bold text-white">{formatEGP(c.amount)}</td>
                    <td className={cn("px-4 py-3 text-xs", c.status === "approved" ? "text-success" : "text-warning")}>{COMMISSION_STATUS_LABEL[c.status]}</td>
                    <td className="px-4 py-3"><CommissionActions id={c.id} status={c.status as "pending" | "approved"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">لسه مفيش عمولات.</p>
        )}
      </section>

      <section aria-labelledby="adjust-title" className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 id="adjust-title" className="text-lg font-extrabold text-white">تسوية يدوية</h2>
        <p className="text-xs text-slate-400">مكافأة (+) أو تصحيح (−) على رصيد مسوّق. بتتسجّل في السجل ومش بتتمسح.</p>
        <AdjustmentForm affiliates={affiliates.map((a) => ({ id: a.id, label: `${a.user.fullName} (${a.code})` }))} />
      </section>
    </div>
  );
}

export default function AdminFinancePage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">المالية والعمولات</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Finance />
      </Suspense>
    </main>
  );
}
