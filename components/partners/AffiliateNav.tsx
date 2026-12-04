"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, MessageCircle, Package, Settings, Star, Wallet } from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "لوحتي", icon: LayoutDashboard },
  { href: "/catalog", label: "الكتالوج", icon: Package },
  { href: "/my-products", label: "منتجاتي", icon: Star },
  { href: "/whatsapp", label: "طلبات واتساب", icon: MessageCircle },
  { href: "/wallet", label: "المحفظة", icon: Wallet },
  { href: "/settings", label: "الإعدادات", icon: Settings },
] as const;

/** Affiliate section nav. Paths are public (partners host); the proxy maps them to /partners/*. */
export function AffiliateNav({ name, code }: { name: string; code: string }) {
  const pathname = usePathname().replace(/^\/partners/, "") || "/";
  return (
    <nav aria-label="قائمة المسوّق" className="border-b border-white/[0.06] bg-ink-soft/60">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <ul className="flex flex-1 gap-1 overflow-x-auto">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                    active ? "bg-gold/15 text-gold" : "text-slate-300 hover:bg-navy hover:text-azure",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <span className="hidden text-xs text-slate-400 md:inline">
          {name} • <span dir="ltr" className="font-bold text-gold">{code}</span>
        </span>
        <form action={signOutAction}>
          <button type="submit" title="تسجيل الخروج" aria-label="تسجيل الخروج" className="rounded-xl p-2 text-slate-400 hover:bg-navy hover:text-danger">
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </nav>
  );
}
