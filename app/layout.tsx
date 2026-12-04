import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { BRAND_NAME, STORE_URL } from "@/lib/site";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
  preload: true,
});

/** Defaults only; each site (store / partners) overrides metadataBase, title and canonical. */
export const metadata: Metadata = {
  metadataBase: new URL(STORE_URL),
  applicationName: BRAND_NAME,
  title: {
    default: `${BRAND_NAME} | متجر التسوق الفاخر`,
    template: `%s | ${BRAND_NAME}`,
  },
  description:
    "اكتشف تشكيلة حصرية من أفضل المنتجات المختارة بعناية في متجر Magic Partners، بتجربة تسوق سلسة، شحن سريع لجميع المحافظات، وضمان حقيقي على كل طلب.",
  formatDetection: { telephone: false },
  icons: { icon: "/favicon.ico" },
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
