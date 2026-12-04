import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AffiliateControls } from "@/components/admin/AffiliateControls";
import { AffiliateProfile } from "@/components/partners/AffiliateProfile";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { PeriodFilter } from "@/components/partners/PeriodFilter";
import { getAffiliateProfile } from "@/lib/affiliates/profile";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { AFFILIATE_STATUS_LABEL } from "@/lib/domain/affiliate-status";
import { parsePeriod, periodRange } from "@/lib/domain/period";

export const metadata: Metadata = { title: "ملف المسوّق" };

/** Placeholder so the shell prerenders; real ids render on demand. */
export function generateStaticParams(): { id: string }[] {
  return [{ id: "_" }];
}

async function AdminAffiliate({
  params,
  searchParams,
}: {
  params: PageProps<"/partners/admin/affiliates/[id]">["params"];
  searchParams: PageProps<"/partners/admin/affiliates/[id]">["searchParams"];
}) {
  const viewer = await requirePermission("affiliates_view");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const period = parsePeriod(sp.period);
  const from = typeof sp.from === "string" ? sp.from : undefined;
  const to = typeof sp.to === "string" ? sp.to : undefined;

  const [admin, data] = await Promise.all([
    db().affiliate.findUnique({
      where: { id },
      select: { status: true, linkEnabled: true, adminNotes: true, rejectionReason: true, phone: true, user: { select: { email: true } } },
    }),
    getAffiliateProfile(id, periodRange(period, new Date(), { from, to })),
  ]);
  if (!admin || !data) notFound();
  const basePath = `/admin/affiliates/${id}`;

  return (
    <div className="space-y-6">
      <Link href="/admin/affiliates" className="text-xs text-slate-400 hover:text-azure">← كل المسوّقين</Link>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-slate-300">
          <p>الحالة: <span className="font-bold text-white">{AFFILIATE_STATUS_LABEL[admin.status]}</span></p>
          <p>الإيميل: <span dir="ltr">{admin.user.email}</span></p>
          <p>الموبايل: <span dir="ltr">{admin.phone}</span></p>
          <p>لينك الإحالة: {admin.linkEnabled ? "شغال" : "متوقف"}</p>
        </div>
        <div className="lg:col-span-2">
          {hasPermission(viewer, "affiliates_manage") ? (
          <AffiliateControls
            affiliateId={id}
            status={admin.status}
            linkEnabled={admin.linkEnabled}
            notes={admin.adminNotes ?? ""}
            rejectionReason={admin.rejectionReason}
          />
          ) : null}
        </div>
      </div>
      <AffiliateProfile data={data} filter={<PeriodFilter basePath={basePath} period={period} from={from} to={to} />} />
    </div>
  );
}

export default function AdminAffiliatePage({ params, searchParams }: PageProps<"/partners/admin/affiliates/[id]">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<PanelSkeleton />}>
        <AdminAffiliate params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
