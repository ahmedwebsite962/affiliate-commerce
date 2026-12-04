import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "نظرة عامة" };

// Phase 5 builds the real overview (sales split, commissions due, top affiliates, tasks).
async function AdminDashboardContent({ searchParams }: { searchParams: PageProps<"/partners/admin/dashboard">["searchParams"] }) {
  const user = await requireStaff();
  const denied = (await searchParams).denied === "1";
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
