import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AffiliateProfile } from "@/components/partners/AffiliateProfile";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { PeriodFilter } from "@/components/partners/PeriodFilter";
import { getAffiliateProfile } from "@/lib/affiliates/profile";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { parsePeriod, periodRange } from "@/lib/domain/period";

export const metadata: Metadata = { title: "لوحتي" };

async function Profile({ searchParams }: { searchParams: PageProps<"/partners/dashboard">["searchParams"] }) {
  const { affiliate } = await requireActiveAffiliate();
  const sp = await searchParams;
  const period = parsePeriod(sp.period);
  const from = typeof sp.from === "string" ? sp.from : undefined;
  const to = typeof sp.to === "string" ? sp.to : undefined;
  // Always the SESSION affiliate — never an id from the URL.
  const data = await getAffiliateProfile(affiliate.id, periodRange(period, new Date(), { from, to }));
  if (!data) notFound();
  return <AffiliateProfile data={data} filter={<PeriodFilter basePath="/dashboard" period={period} from={from} to={to} />} />;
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
