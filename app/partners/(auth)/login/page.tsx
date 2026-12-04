import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignIn } from "@/components/partners/GoogleSignIn";
import { AuthCard } from "@/components/partners/PartnersShell";
import { LoginForm } from "@/components/partners/LoginForm";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return (
    <AuthCard title="أهلاً بيك تاني" subtitle="سجّل دخولك لبوابة المسوّقين أو لوحة الإدارة.">
      <Suspense fallback={<div className="h-12" />}>
        <GoogleSignIn label="الدخول بحساب جوجل" />
      </Suspense>
      <LoginForm />
    </AuthCard>
  );
}
