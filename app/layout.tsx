import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Magic Partners | متجر التسوق الفاخر",
    template: "%s | Magic Partners",
  },
  description:
    "اكتشف تشكيلة حصرية من أفضل المنتجات المختارة بعناية في متجر Magic Partners، بتجربة تسوق سلسة، شحن سريع لجميع المحافظات، وضمان حقيقي على كل طلب.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  console.log("==== NAVBAR CHECK ====", Navbar);
  return (
   
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} h-full antialiased`}
    >
      <body
        className={`${cairo.className} min-h-full flex flex-col bg-[#08080A] text-slate-100 selection:bg-[#F5BD02] selection:text-[#08080A]`}
      >
        <Navbar />
        <div className="flex flex-1 flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}