import type { Metadata } from "next";
import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import { BRAND_NAME, STORE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(STORE_URL),
  keywords: [
    "Magic Partners",
    "متجر أونلاين",
    "تسوق أونلاين مصر",
    "الدفع عند الاستلام",
    "شحن لجميع المحافظات",
    "منتجات أصلية",
    "عروض وخصومات",
  ],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: BRAND_NAME,
    url: STORE_URL,
    images: [{ url: "/logo.jpeg", alt: `شعار ${BRAND_NAME}` }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function StoreLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
    </>
  );
}
