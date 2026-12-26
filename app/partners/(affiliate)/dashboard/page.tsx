import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wallet } from "lucide-react";
import { Suspense } from "react";
import { AffiliateProfile } from "@/components/partners/AffiliateProfile";
import { LinkAccessPanel, LinkAccessProvider } from "@/components/partners/LinkAccess";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { PeriodFilter } from "@/components/partners/PeriodFilter";
import { getAffiliateProfile } from "@/lib/affiliates/profile";
import { getLinkAccess } from "@/lib/affiliates/link-requests";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { parsePeriod, periodRange } from "@/lib/domain/period";
import { walletSummary } from "@/lib/finance/wallet";
import { formatEGP } from "@/lib/money";

export const metadata: Metadata = { title: "لوحتي" };

async function Profile({ searchParams }: { searchParams: PageProps<"/partners/dashboard">["searchParams"] }) {
  const { affiliate } = await requireActiveAffiliate();
  const sp = await searchParams;
  const period = parsePeriod(sp.period);
  const from = typeof sp.from === "string" ? sp.from : undefined;
  const to = typeof sp.to === "string" ? sp.to : undefined;
  const [data, wallet, access] = await Promise.all([
    getAffiliateProfile(affiliate.id, periodRange(period, new Date(), { from, to })),
    walletSummary(affiliate.id),
    getLinkAccess(affiliate.id),
  ]);
  if (!data) notFound();
  return (
    <div className="space-y-6">
      <LinkAccessProvider access={access}>
        <LinkAccessPanel />
      </LinkAccessProvider>
      <Link
        href="/wallet"
        title="المحفظة وطلب السحب"
        className="flex flex-wrap items-center gap-4 rounded-2xl border border-gold/40 bg-gold/[0.06] p-5 transition-colors hover:border-gold"
      >
        <Wallet aria-hidden="true" className="h-8 w-8 text-gold" />
        <div>
          <p className="text-xs text-slate-400">متاح للسحب</p>
          <p className="text-2xl font-extrabold text-gold">{formatEGP(wallet.balance)}</p>
        </div>
        <p className="text-sm text-slate-300">معلّق: {formatEGP(wallet.pending + wallet.holding)}</p>
        <span className="ms-auto text-sm font-bold text-azure">اطلب سحب ←</span>
      </Link>
      <AffiliateProfile data={data} filter={<PeriodFilter basePath="/dashboard" period={period} from={from} to={to} />} />
    </div>
  );
}

export default function AffiliateDashboardPage({ searchParams }: PageProps<"/partners/dashboard">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
