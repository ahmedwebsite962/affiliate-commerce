import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DesignerCredit } from "@/components/brand/DesignerCredit";
import { BRAND_NAME, storeUrl } from "@/lib/site";

export function PartnersShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-1/4 h-[28rem] w-[28rem] rounded-full bg-gold/10 blur-[150px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-10 h-96 w-96 rounded-full bg-azure/10 blur-[150px]"
      />
      <header className="relative z-10 border-b border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" title={`${BRAND_NAME} — بوابة المسوّقين`} className="inline-flex items-center gap-3">
            <span className="relative block h-11 w-28 overflow-hidden rounded-xl border border-gold/40 bg-surface-2">
              <Image
                src="/logo.jpeg"
                alt={`شعار ${BRAND_NAME}`}
                title={BRAND_NAME}
                fill
                sizes="112px"
                priority
                className="scale-[1.22] object-cover mix-blend-lighten"
              />
            </span>
            <span className="text-sm font-extrabold text-gold">بوابة المسوّقين</span>
          </Link>
          <a
            href={storeUrl("/")}
            title={`الذهاب إلى متجر ${BRAND_NAME}`}
            className="text-xs font-semibold text-slate-300 transition-colors hover:text-azure"
          >
            زيارة المتجر
          </a>
        </div>
      </header>
      <div className="relative z-10 flex flex-1 flex-col">{children}</div>
      <footer className="relative z-10 flex flex-col items-center gap-4 border-t border-white/[0.06] py-6 text-center text-xs text-slate-500">
        <p>© {BRAND_NAME} — برنامج الشركاء</p>
        <DesignerCredit />
      </footer>
    </div>
  );
}

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-gold/25 bg-gradient-to-bl from-surface-3 via-ink-soft to-ink p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold text-white">{title}</h1>
        {subtitle ? <p className="mt-2 text-sm leading-relaxed text-slate-400">{subtitle}</p> : null}
        <div className="mt-6">{children}</div>
      </section>
    </main>
  );
}

export function PanelSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl animate-pulse space-y-4 px-4 py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">جاري التحميل…</span>
      <div className="h-8 w-48 rounded-xl bg-surface-3" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
