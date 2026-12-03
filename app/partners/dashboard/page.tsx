import type { Metadata } from "next";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "لوحة المسوّق" };

// Phase 4 builds the full affiliate profile page here.
export default async function AffiliateDashboardPage() {
  const user = await requireActiveAffiliate();
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-white">أهلاً {user.fullName}</h1>
      <p className="mt-2 text-sm text-slate-400">
        كودك: <span dir="ltr" className="font-bold text-gold">{user.affiliate.code}</span>
      </p>
      <form action={signOutAction} className="mt-6">
        <Button type="submit" variant="ghost" size="sm">تسجيل الخروج</Button>
      </form>
    </main>
  );
}
