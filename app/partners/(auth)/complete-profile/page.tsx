import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/partners/PartnersShell";
import { CompleteProfileForm } from "@/components/partners/CompleteProfileForm";
import { getAuthIdentity } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/roles";
import { db } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "استكمال بيانات المسوّق",
  description: "استكمل رقم الموبايل والمحافظة لإنهاء تسجيلك كمسوّق.",
  alternates: { canonical: "/complete-profile" },
};

async function ProfileStep() {
  const identity = await getAuthIdentity();
  if (!identity) redirect("/login");
  const existing = await db().user.findUnique({
    where: { id: identity.id },
    select: { role: true, isActive: true, affiliate: { select: { status: true } } },
  });
  if (existing) {
    if (!existing.isActive) redirect("/login?error=disabled");
    redirect(homePathFor(existing.role, existing.affiliate?.status ?? null));
  }
  return (
    <AuthCard
      title="خطوة أخيرة"
      subtitle="دخلت بحساب جوجل بنجاح. محتاجين رقم موبايلك ومحافظتك عشان نراجع طلب انضمامك."
    >
      <CompleteProfileForm email={identity.email} suggestedName={identity.suggestedName} />
    </AuthCard>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<AuthCard title="جاري التحميل…"><div className="h-24" /></AuthCard>}>
      <ProfileStep />
    </Suspense>
  );
}
