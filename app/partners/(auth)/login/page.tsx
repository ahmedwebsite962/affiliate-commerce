import type { Metadata } from "next";
import { AuthCard } from "@/components/partners/PartnersShell";
import { LoginForm } from "@/components/partners/LoginForm";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return (
    <AuthCard title="أهلاً بيك تاني" subtitle="سجّل دخولك لبوابة المسوّقين أو لوحة الإدارة.">
      <LoginForm />
    </AuthCard>
  );
}
