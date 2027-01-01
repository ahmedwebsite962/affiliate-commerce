import type { Metadata } from "next";
import { PartnersShell } from "@/components/partners/PartnersShell";
import { BRAND_NAME, PARTNERS_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(PARTNERS_URL),
  title: {
    default: `برنامج المسوّقين بالعمولة | ${BRAND_NAME}`,
    template: `%s | بوابة مسوّقي ${BRAND_NAME}`,
  },
  description:
    "انضم لبرنامج المسوّقين في Magic Partners: سوّق منتجاتنا بلينك خاص أو بطلبات واتساب، واكسب عمولة على كل طلب يتم توصيله، مع محفظة وسحب أرباح سهل.",
  keywords: ["تسويق بالعمولة", "أفلييت مصر", "ربح من التسويق", "مسوّق بالعمولة", "Magic Partners"],
  openGraph: { type: "website", locale: "ar_EG", siteName: `${BRAND_NAME} Partners`, url: PARTNERS_URL },
  icons: { icon: "/brand/partners-icon.png", apple: "/brand/partners-icon.png" },
  robots: { index: true, follow: true },
};

export default function PartnersLayout({ children }: LayoutProps<"/partners">) {
  return <PartnersShell>{children}</PartnersShell>;
}
