import type { Metadata } from "next";
import { TrackForm } from "@/components/store/TrackForm";
import { STORE_BRAND_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "تتبّع طلبك",
  description: `اعرف حالة طلبك من ${STORE_BRAND_NAME} برقم الموبايل ورقم الطلب: قيد المراجعة، تم التأكيد، جاري الشحن أو تم التسليم.`,
  keywords: ["تتبع الطلب", "حالة الطلب", "شحن", STORE_BRAND_NAME],
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">تتبّع طلبك</h1>
      <p className="mb-6 mt-2 text-sm text-slate-400">اكتب رقم الموبايل ورقم الطلب اللي وصلك بعد الشراء.</p>
      <TrackForm />
    </main>
  );
}
