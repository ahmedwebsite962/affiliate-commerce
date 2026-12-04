import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { PayoutMethods, PayoutRequestForm, type MethodView } from "@/components/partners/WalletForms";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { COMMISSION_STATUS_LABEL } from "@/lib/domain/commission";
import { maskAccount, OPEN_PAYOUT_STATUSES, PAYOUT_METHOD_LABEL, PAYOUT_STATUS_LABEL } from "@/lib/domain/payout";
import type { LedgerEntryType } from "@/lib/generated/prisma/enums";
import { signedReceiptUrl } from "@/lib/finance/receipts";
import { walletSummary } from "@/lib/finance/wallet";
import { formatEGP } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "المحفظة والسحب",
  description: "رصيد عمولاتك، طلبات السحب ووسائل الاستلام.",
  robots: { index: false, follow: false },
};

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

const LEDGER_LABEL: Record<LedgerEntryType, string> = {
  commission_approved: "عمولة اتأكدت",
  payout_hold: "طلب سحب",
  payout_released: "رجوع مبلغ طلب سحب مرفوض",
  commission_reversed: "خصم عمولة (مرتجع / إلغاء)",
  adjustment: "تسوية من الإدارة",
};

function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-2xl border p-5", accent ? "border-gold/40 bg-gold/[0.06]" : "border-white/[0.07] bg-white/[0.02]")}>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={cn("mt-1 text-2xl font-extrabold", accent ? "text-gold" : "text-white")}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

async function Wallet() {
  const { affiliate } = await requireActiveAffiliate();
  const [summary, settings, methods, payouts, ledger, commissions] = await Promise.all([
    walletSummary(affiliate.id),
    getSettings(),
    db().payoutMethod.findMany({ where: { affiliateId: affiliate.id }, orderBy: { createdAt: "asc" } }),
    db().payoutRequest.findMany({ where: { affiliateId: affiliate.id }, orderBy: { requestedAt: "desc" }, take: 20 }),
    db().ledgerEntry.findMany({ where: { affiliateId: affiliate.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    db().commission.findMany({
      where: { affiliateId: affiliate.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, amount: true, status: true, createdAt: true, order: { select: { eoOrderNumber: true } } },
    }),
  ]);
  const methodViews: MethodView[] = methods.map((m) => ({
    id: m.id, type: m.type, accountName: m.accountName, masked: maskAccount(m.accountNumber), bankName: m.bankName, isDefault: m.isDefault,
  }));
  const receipts = new Map(
    await Promise.all(
      payouts.filter((p) => p.receiptPath).map(async (p) => [p.id, await signedReceiptUrl(p.receiptPath!).catch(() => null)] as const),
    ),
  );
  const hasOpen = payouts.some((p) => OPEN_PAYOUT_STATUSES.includes(p.status));

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat accent label="متاح للسحب" value={formatEGP(summary.balance)} />
        <Stat label="عمولات معلّقة" value={formatEGP(summary.pending + summary.holding)} hint="هتبقى متاحة أول ما الطلبات تتسلّم" />
        <Stat label="في طلب سحب" value={formatEGP(summary.inPayout)} />
        <Stat label="اتحوّلك لحد دلوقتي" value={formatEGP(summary.paidOut)} />
      </div>

      <section aria-labelledby="request-title" className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 id="request-title" className="mb-4 text-lg font-extrabold text-white">طلب سحب</h2>
        <PayoutRequestForm
          methods={methodViews}
          balanceEgp={summary.balance / 100}
          minPayoutEgp={settings.minPayout / 100}
          hasOpenRequest={hasOpen}
        />
      </section>

      <section aria-labelledby="payouts-title" className="space-y-3">
        <h2 id="payouts-title" className="text-lg font-extrabold text-white">طلبات السحب</h2>
        {payouts.length ? (
          <ul className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.07]">
            {payouts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <span className="font-bold text-white">{formatEGP(p.amount)}</span>
                <span className="text-slate-400">{PAYOUT_METHOD_LABEL[p.method]}</span>
                <span className="text-slate-500">{dateFmt.format(p.requestedAt)}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", p.status === "paid" ? "bg-success/15 text-success" : p.status === "rejected" ? "bg-danger/15 text-danger" : "bg-warning/15 text-warning")}>
                  {PAYOUT_STATUS_LABEL[p.status]}
                </span>
                {p.transferRef ? <span className="text-xs text-slate-400">مرجع التحويل: <span dir="ltr">{p.transferRef}</span></span> : null}
                {receipts.get(p.id) ? (
                  <a href={receipts.get(p.id)!} target="_blank" rel="noopener noreferrer" title="عرض إيصال التحويل" className="text-xs font-bold text-azure hover:text-gold">الإيصال</a>
                ) : null}
                {p.rejectionReason ? <span className="w-full text-xs text-danger">السبب: {p.rejectionReason}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">مفيش طلبات سحب لسه.</p>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="commissions-title" className="space-y-3">
          <h2 id="commissions-title" className="text-lg font-extrabold text-white">آخر العمولات</h2>
          {commissions.length ? (
            <ul className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.07]">
              {commissions.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="text-slate-300">طلب <span dir="ltr">#{c.order.eoOrderNumber ?? "—"}</span></span>
                  <span className="font-bold text-white">{formatEGP(c.amount)}</span>
                  <span className={cn("ms-auto text-xs", c.status === "approved" ? "text-success" : c.status === "cancelled" || c.status === "reversed" ? "text-danger" : "text-warning")}>
                    {COMMISSION_STATUS_LABEL[c.status]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">لسه مفيش عمولات. أول طلب من رابطك هيظهر هنا.</p>
          )}
        </section>

        <section aria-labelledby="ledger-title" className="space-y-3">
          <h2 id="ledger-title" className="text-lg font-extrabold text-white">حركة الرصيد</h2>
          {ledger.length ? (
            <ul className="divide-y divide-white/[0.05] rounded-2xl border border-white/[0.07]">
              {ledger.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="text-slate-300">{LEDGER_LABEL[e.type]}</span>
                  <span className="text-xs text-slate-500">{dateFmt.format(e.createdAt)}</span>
                  <span dir="ltr" className={cn("ms-auto font-bold", e.amount >= 0 ? "text-success" : "text-danger")}>
                    {e.amount >= 0 ? "+" : "−"}{formatEGP(Math.abs(e.amount))}
                  </span>
                  {e.type === "adjustment" && e.reason ? <span className="w-full text-xs text-slate-500">{e.reason}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">مفيش حركة لسه.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="methods-title" className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 id="methods-title" className="mb-4 text-lg font-extrabold text-white">وسائل الاستلام</h2>
        <PayoutMethods methods={methodViews} />
      </section>
    </div>
  );
}

export default function WalletPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">المحفظة والسحب</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Wallet />
      </Suspense>
    </main>
  );
}
