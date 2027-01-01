import Image from "next/image";
import { STORE_BRAND_NAME } from "@/lib/site";

export const INTRO_SCRIPT = `try{if(!sessionStorage.getItem("mp_intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.setAttribute("data-intro","");sessionStorage.setItem("mp_intro","1")}}catch(e){}`;

/** First-visit splash for the store: the Magic Herbal logo. */
export function IntroSplash() {
  return (
    <div aria-hidden="true" className="intro-splash pointer-events-none fixed inset-0 z-[100] flex-col items-center justify-center gap-5 bg-surface">
      <div className="intro-logo">
        <Image src="/brand/magic-herbal-logo.webp" alt="" width={560} height={246} priority sizes="240px" className="h-auto w-56" />
      </div>
      <p className="text-sm font-bold text-slate-400">منتجات طبيعية لصحتك وجمالك</p>
      <span className="sr-only">{STORE_BRAND_NAME}</span>
    </div>
  );
}
