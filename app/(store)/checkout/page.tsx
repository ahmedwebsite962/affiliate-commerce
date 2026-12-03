import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { getShippingOptions } from "@/lib/checkout/shipping";

export const metadata: Metadata = {
  title: "إتمام الطلب",
  description: "أكمل بيانات التوصيل واطلب منتجاتك مع الدفع عند الاستلام.",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const shipping = await getShippingOptions();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white sm:text-3xl">إتمام الطلب</h1>
      <CheckoutForm shipping={shipping} />
    </main>
  );
}
