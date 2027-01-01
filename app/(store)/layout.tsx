import type { Metadata, Viewport } from "next";
import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import { WhatsappFloat } from "@/components/store/WhatsappFloat";
import { INTRO_SCRIPT, IntroSplash } from "@/components/brand/IntroSplash";
import { getStoreCategories } from "@/lib/catalog/queries";
import { getStoreContact } from "@/lib/store-contact";
import { STORE_BRAND_NAME, STORE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(STORE_URL),
  title: {
    default: `${STORE_BRAND_NAME} | منتجات طبيعية لصحتك وجمالك`,
    template: `%s | ${STORE_BRAND_NAME}`,
  },
  applicationName: STORE_BRAND_NAME,
  keywords: [
    "Magic Herbal",
    "ماجيك هيربال",
    "منتجات طبيعية",
    "مكملات غذائية طبيعية",
    "التخسيس وإدارة الوزن",
    "سد الشهية",
    "العناية بالبشرة",
    "فيتامين سي للبشرة",
    "الدفع عند الاستلام",
    "شحن لجميع المحافظات",
  ],
  icons: { icon: "/brand/magic-herbal-icon.png", apple: "/brand/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: STORE_BRAND_NAME,
    url: STORE_URL,
    images: [{ url: "/brand/magic-herbal-og.jpg", width: 1200, height: 630, alt: `شعار ${STORE_BRAND_NAME}` }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [categories, contact] = await Promise.all([getStoreCategories(), getStoreContact()]);
  return (
    <div className="theme-herbal flex min-h-full flex-1 flex-col">
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <IntroSplash />
      <Navbar categories={categories} />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer categories={categories} contact={contact} />
      {contact.whatsapp ? <WhatsappFloat phone={contact.whatsapp} /> : null}
    </div>
  );
}
