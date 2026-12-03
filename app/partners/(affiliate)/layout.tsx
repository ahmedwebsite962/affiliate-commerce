import type { Metadata } from "next";
import { Suspense } from "react";
import { AffiliateGate } from "@/components/partners/Gates";
import { PanelSkeleton } from "@/components/partners/PartnersShell";

export const metadata: Metadata = {
  title: { default: "لوحة المسوّق", template: "%s | لوحة المسوّق" },
  robots: { index: false, follow: false },
};

export default function AffiliateLayout({ children }: LayoutProps<"/partners">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <AffiliateGate>{children}</AffiliateGate>
    </Suspense>
  );
}
