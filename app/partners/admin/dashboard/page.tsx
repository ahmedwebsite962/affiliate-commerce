import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { recentAffiliateOrderCount } from "@/lib/admin/dashboard";
import { hasPermission } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";
import { formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "نظرة عامة" };

async function AdminDashboardContent({ searchParams }: { searchParams: PageProps<"/partners/admin/dashboard">["searchParams"] }) {
  const user = await requireStaff();
  const denied = (await searchParams).denied === "1";
  const affiliateOrders = hasPermission(user, "orders_view")
    ? await recentAffiliateOrderCount()
    : 0;
  const linkRequests = hasPermission(user, "affiliates_view")
    ? await db().linkRequest.count({ where: { status: "pending", affiliate: { user: { role: "affiliate" } } } })
    : 0;
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">لوحة الإدارة</h1>
      <p className="mt-2 text-sm text-slate-400">
        {user.fullName} — {user.role === "owner" ? "المالك" : "فريق العمل"}
      </p>
      {denied ? (
        <p role="alert" className="mt-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-warning">
          معندكش صلاحية تفتح الصفحة دي. اطلب الصلاحية من المالك.
        </p>
      ) : null}
      {affiliateOrders ? (
        <Link
          href="/admin/orders?source=affiliate_order"
          title="طلبات المسوّقين"
          className="mt-6 block rounded-xl border border-azure/40 bg-azure/[0.06] p-4 text-sm font-bold text-azure hover:border-azure"
        >
          المسوّقين ضافوا {formatNumber(affiliateOrders)} طلب في آخر ٢٤ ساعة ←
        </Link>
      ) : null}
      {linkRequests ? (
        <Link
          href="/admin/affiliates?link=requests"
          title="طلبات تفعيل لينك الإحالة"
          className="mt-6 block rounded-xl border border-gold/40 bg-gold/[0.06] p-4 text-sm font-bold text-gold hover:border-gold"
        >
          فيه {formatNumber(linkRequests)} طلب تفعيل لينك إحالة مستني ردك ←
        </Link>
      ) : null}
    </main>
  );
}

export default function AdminDashboardPage({ searchParams }: PageProps<"/partners/admin/dashboard">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AdminDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
