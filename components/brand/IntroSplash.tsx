import { BRAND_NAME } from "@/lib/site";
import { LogoCoin } from "./LogoCoin";

export const INTRO_SCRIPT = `try{if(!sessionStorage.getItem("mp_intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.setAttribute("data-intro","");sessionStorage.setItem("mp_intro","1")}}catch(e){}`;

export function IntroSplash() {
  return (
    <div aria-hidden="true" className="intro-splash pointer-events-none fixed inset-0 z-[100] flex-col items-center justify-center gap-5 bg-ink">
      <div className="intro-logo">
        <LogoCoin className="h-28 w-28" />
      </div>
      <p dir="ltr" className="gold-text text-sm font-extrabold tracking-[0.4em]">{BRAND_NAME.toUpperCase()}</p>
    </div>
  );
}
