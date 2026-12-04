import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffGate } from "@/components/partners/Gates";
import { PanelSkeleton } from "@/components/partners/PartnersShell";

export const metadata: Metadata = {
  title: { default: "لوحة الإدارة", template: "%s | الإدارة" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/partners/admin">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <StaffGate>
        {children}
      </StaffGate>
    </Suspense>
  );
}
