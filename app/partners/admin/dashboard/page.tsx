import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireStaff } from "@/lib/auth/session";
import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "نظرة عامة" };

// Phase 5 builds the real overview (sales split, commissions due, top affiliates, tasks).
async function AdminDashboardContent() {
  const user = await requireStaff();
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">لوحة الإدارة</h1>
      <p className="mt-2 text-sm text-slate-400">
        {user.fullName} — {user.role === "owner" ? "المالك" : "فريق العمل"}
      </p>
      <form action={signOutAction} className="mt-6">
        <Button type="submit" variant="ghost" size="sm">تسجيل الخروج</Button>
      </form>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
