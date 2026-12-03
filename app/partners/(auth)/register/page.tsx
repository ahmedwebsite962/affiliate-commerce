import type { Metadata } from "next";
import { AuthCard } from "@/components/partners/PartnersShell";
import { RegisterForm } from "@/components/partners/RegisterForm";

export const metadata: Metadata = {
  title: "سجّل كمسوّق",
  alternates: { canonical: "/register" },
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="انضم كمسوّق"
      subtitle="املأ بياناتك وهنراجع طلبك في أقرب وقت. بعد الموافقة هتقدر تبدأ تبيع وتكسب."
    >
      <RegisterForm />
    </AuthCard>
  );
}
