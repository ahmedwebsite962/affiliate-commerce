import type { Metadata } from "next";
import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import { WhatsappFloat } from "@/components/store/WhatsappFloat";
import { INTRO_SCRIPT, IntroSplash } from "@/components/brand/IntroSplash";
import { getStoreCategories } from "@/lib/catalog/queries";
import { getStoreContact } from "@/lib/store-contact";
import { BRAND_NAME, STORE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(STORE_URL),
  keywords: [
    "Magic Partners",
    "متجر أونلاين",
    "تسوق أونلاين مصر",
    "منتجات العناية بالبشرة",
    "سيروم للوجه",
    "العناية بالجسم",
    "زيوت طبيعية",
    "الدفع عند الاستلام",
    "شحن لجميع المحافظات",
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

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [categories, contact] = await Promise.all([getStoreCategories(), getStoreContact()]);
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <IntroSplash />
      <Navbar categories={categories} />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer categories={categories} contact={contact} />
      {contact.whatsapp ? <WhatsappFloat phone={contact.whatsapp} /> : null}
    </>
  );
}
