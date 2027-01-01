import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { STORE_BRAND_NAME, STORE_URL } from "@/lib/site";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(STORE_URL),
  applicationName: STORE_BRAND_NAME,
  title: {
    default: `${STORE_BRAND_NAME} | منتجات طبيعية لصحتك وجمالك`,
    template: `%s | ${STORE_BRAND_NAME}`,
  },
  description:
    "متجر Magic Herbal: مكملات غذائية طبيعية ومنتجات عناية بالبشرة أصلية ومرخصة، بشحن سريع لجميع المحافظات والدفع عند الاستلام.",
  formatDetection: { telephone: false },
  icons: { icon: "/brand/partners-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${cairo.variable} h-full antialiased`}>
      <body
        suppressHydrationWarning
        className={`${cairo.className} flex min-h-full flex-col bg-ink text-slate-100 selection:bg-gold selection:text-ink`}
      >
        {children}
      </body>
    </html>
  );
}
