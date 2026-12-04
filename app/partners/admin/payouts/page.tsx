import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PayoutActions } from "@/components/admin/FinanceActions";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireOwner } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { OPEN_PAYOUT_STATUSES, PAYOUT_METHOD_LABEL, PAYOUT_STATUS_LABEL } from "@/lib/domain/payout";
import { signedReceiptUrl } from "@/lib/finance/receipts";
import { ledgerBalance } from "@/lib/finance/wallet";
import { formatEGP } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "طلبات السحب", robots: { index: false, follow: false } };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

type Snapshot = { accountName?: string; accountNumber?: string; bankName?: string | null };

async function Payouts() {
  await requireOwner();
  const rows = await db().payoutRequest.findMany({
    orderBy: [{ requestedAt: "desc" }],
    take: 100,
    include: { affiliate: { select: { id: true, code: true, user: { select: { fullName: true } } } } },
  });
  const open = rows.filter((r) => OPEN_PAYOUT_STATUSES.includes(r.status));
  const closed = rows.filter((r) => !OPEN_PAYOUT_STATUSES.includes(r.status));
  const balances = new Map(await Promise.all(open.map(async (r) => [r.affiliateId, await ledgerBalance(db(), r.affiliateId)] as const)));
  const receipts = new Map(
    await Promise.all(closed.filter((r) => r.receiptPath).map(async (r) => [r.id, await signedReceiptUrl(r.receiptPath!).catch(() => null)] as const)),
  );

  return (
    <div className="space-y-10">
      <section aria-labelledby="open-title" className="space-y-3">
        <h2 id="open-title" className="text-lg font-extrabold text-white">مفتوحة ({open.length.toLocaleString("ar-EG")})</h2>
        {open.length ? (
          <ul className="space-y-3">
            {open.map((r) => {
              const snap = (r.methodSnapshot ?? {}) as Snapshot;
              return (
                <li key={r.id} className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                    <span className="text-xl font-extrabold text-gold">{formatEGP(r.amount)}</span>
                    <Link href={`/admin/affiliates/${r.affiliate.id}`} title="ملف المسوّق" className="font-bold text-white hover:text-azure">
                      {r.affiliate.user.fullName} <span dir="ltr" className="text-xs text-slate-400">({r.affiliate.code})</span>
                    </Link>
                    <span className="text-slate-500">{dateFmt.format(r.requestedAt)}</span>
                    <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-bold text-warning">{PAYOUT_STATUS_LABEL[r.status]}</span>
                    <span className="text-xs text-slate-400">رصيده بعد الحجز: {formatEGP(balances.get(r.affiliateId) ?? 0)}</span>
                  </div>
                  <p className="rounded-xl bg-ink/60 px-3 py-2 text-sm text-slate-200">
                    {PAYOUT_METHOD_LABEL[r.method]} • {snap.accountName ?? "—"}
                    {snap.bankName ? ` • ${snap.bankName}` : ""} •{" "}
                    <span dir="ltr" className="font-mono font-bold text-white select-all">{snap.accountNumber ?? "—"}</span>
                  </p>
                  <PayoutActions id={r.id} status={r.status as "requested" | "under_review"} />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">مفيش طلبات سحب مستنية.</p>
        )}
      </section>

      <section aria-labelledby="history-title" className="space-y-3">
        <h2 id="history-title" className="text-lg font-extrabold text-white">السجل</h2>
        {closed.length ? (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.07]">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">سجل طلبات السحب</caption>
              <thead className="bg-surface-2 text-xs text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">المسوّق</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">المبلغ</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">الحالة</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">التاريخ</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">مرجع / سبب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {closed.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 text-slate-200">{r.affiliate.user.fullName}</td>
                    <td className="px-4 py-3 font-bold text-white">{formatEGP(r.amount)}</td>
                    <td className={cn("px-4 py-3 text-xs font-bold", r.status === "paid" ? "text-success" : "text-danger")}>{PAYOUT_STATUS_LABEL[r.status]}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{dateFmt.format(r.paidAt ?? r.rejectedAt ?? r.requestedAt)}</td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {r.transferRef ? <span dir="ltr">{r.transferRef}</span> : r.rejectionReason}
                      {receipts.get(r.id) ? (
                        <a href={receipts.get(r.id)!} target="_blank" rel="noopener noreferrer" title="عرض الإيصال" className="ms-2 font-bold text-azure hover:text-gold">الإيصال</a>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">مفيش سجل لسه.</p>
        )}
      </section>
    </div>
  );
}

export default function AdminPayoutsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">طلبات السحب</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Payouts />
      </Suspense>
    </main>
  );
}
