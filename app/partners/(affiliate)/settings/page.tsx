import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { ProfileForm } from "@/components/partners/ProfileForm";
import { requireActiveAffiliate } from "@/lib/auth/session";
import { db } from "@/lib/db/prisma";

export const metadata: Metadata = { title: "الإعدادات" };

async function Settings() {
  const user = await requireActiveAffiliate();
  const a = await db().affiliate.findUniqueOrThrow({ where: { id: user.affiliate.id }, select: { phone: true, governorate: true } });
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="mb-1 text-lg font-extrabold text-white">بياناتي</h2>
        <p className="mb-4 text-xs text-slate-400">
          الإيميل: <span dir="ltr">{user.email}</span> • كود المسوّق: <span dir="ltr" className="font-bold text-gold">{user.affiliate.code}</span>
        </p>
        <ProfileForm initial={{ fullName: user.fullName, phone: a.phone, governorate: a.governorate }} />
      </section>
    </div>
  );
}

export default function AffiliateSettingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">الإعدادات</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}
