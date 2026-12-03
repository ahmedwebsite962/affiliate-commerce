import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PanelSkeleton } from "@/components/partners/PartnersShell";
import { requireStaff } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "الإعدادات" };

async function Settings() {
  const user = await requireStaff();
  const s = await getSettings();
  const wa = s.ownerWhatsapp ? `0${s.ownerWhatsapp.replace(/^20/, "")}` : "";
  return (
    <SettingsForm
      canEdit={user.role === "owner"}
      initial={{
        affiliateLinksEnabled: s.affiliateLinksEnabled,
        refCookieDays: s.refCookieDays,
        ownerWhatsapp: wa,
        maxMarkupPercent: s.maxMarkupBp === null ? null : s.maxMarkupBp / 100,
        showHiddenProducts: s.showHiddenProducts,
      }}
    />
  );
}

export default function AdminSettingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white">الإعدادات</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Settings />
      </Suspense>
    </main>
  );
}
