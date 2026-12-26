import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AffiliateControls } from "@/components/admin/AffiliateControls";
import { LinkRequestReview } from "@/components/admin/LinkRequestReview";
import { AffiliateProfile } from "@/components/partners/AffiliateProfile";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { PeriodFilter } from "@/components/partners/PeriodFilter";
import { getLinkRequestHistory } from "@/lib/affiliates/link-requests";
import { getAffiliateProfile } from "@/lib/affiliates/profile";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { AFFILIATE_STATUS_LABEL } from "@/lib/domain/affiliate-status";
import { parsePeriod, periodRange } from "@/lib/domain/period";
import { affiliateDeliveryRate } from "@/lib/finance/delivery-rate";
import { walletSummary } from "@/lib/finance/wallet";
import { formatEGP, formatNumber, formatRateBp } from "@/lib/money";

export const metadata: Metadata = { title: "ملف المسوّق" };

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

  const isOwner = viewer.role === "owner";
  const [admin, data, delivery, wallet, linkRequests] = await Promise.all([
    db().affiliate.findUnique({
      where: { id },
      select: { status: true, linkEnabled: true, adminNotes: true, rejectionReason: true, phone: true, user: { select: { email: true } } },
    }),
    getAffiliateProfile(id, periodRange(period, new Date(), { from, to })),
    affiliateDeliveryRate(id),
    isOwner ? walletSummary(id) : Promise.resolve(null),
    getLinkRequestHistory(id),
  ]);
  if (!admin || !data) notFound();
  const basePath = `/admin/affiliates/${id}`;

  return (
    <div className="space-y-6">
      <Link href="/admin/affiliates" title="كل المسوّقين" className="text-xs text-slate-400 hover:text-azure">← كل المسوّقين</Link>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-1 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-slate-300">
          <p>الحالة: <span className="font-bold text-white">{AFFILIATE_STATUS_LABEL[admin.status]}</span></p>
          <p>الإيميل: <span dir="ltr">{admin.user.email}</span></p>
          <p>الموبايل: <span dir="ltr">{admin.phone}</span></p>
          <p>
            لينك الإحالة: {admin.linkEnabled ? "شغال" : "متوقف"}
            {linkRequests.some((r) => r.status === "pending") ? (
              <a href="#link-requests" className="ms-2 rounded-full bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold" title="طلب تفعيل اللينك">
                طلب تفعيل جديد
              </a>
            ) : null}
          </p>
          <p>
            نسبة التسليم:{" "}
            <span className={delivery.watch ? "font-bold text-danger" : "font-bold text-white"}>
              {delivery.rateBp === null ? "—" : formatRateBp(delivery.rateBp)}
            </span>{" "}
            <span className="text-xs text-slate-500">({formatNumber(delivery.delivered)} من {formatNumber(delivery.finished)} طلب منتهي)</span>
            {delivery.watch ? <span className="ms-2 rounded-full bg-danger/15 px-2 py-0.5 text-xs font-bold text-danger">تحت المراقبة</span> : null}
          </p>
          {wallet ? (
            <p>
              المحفظة: <span className="font-bold text-gold">{formatEGP(wallet.balance)}</span> متاح •{" "}
              {formatEGP(wallet.pending + wallet.holding)} معلّق • {formatEGP(wallet.paidOut)} اتحوّل{" "}
              <Link href="/admin/finance" className="text-xs text-azure hover:text-gold" title="المالية والتسويات">تسوية</Link>
            </p>
          ) : null}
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
      <LinkRequestReview requests={linkRequests} canManage={hasPermission(viewer, "affiliates_manage")} />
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
