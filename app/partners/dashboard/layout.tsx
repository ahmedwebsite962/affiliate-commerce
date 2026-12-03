import type { Metadata } from "next";
import { Suspense } from "react";
import { AffiliateGate } from "@/components/partners/Gates";
import { PanelSkeleton } from "@/components/partners/PartnersShell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AffiliateDashboardLayout({ children }: LayoutProps<"/partners/dashboard">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AffiliateGate>{children}</AffiliateGate>
    </Suspense>
  );
}
