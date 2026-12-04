import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { hasPermission } from "@/lib/auth/permissions";
import type { Role, StaffPermission } from "@/lib/generated/prisma/enums";

type NavUser = { fullName: string; role: Role; permissions: StaffPermission[] };

const LINKS: { href: string; label: string; allowed: (u: NavUser) => boolean }[] = [
  { href: "/admin/dashboard", label: "نظرة عامة", allowed: () => true },
  { href: "/admin/affiliates", label: "المسوّقين", allowed: (u) => hasPermission(u, "affiliates_view") },
  { href: "/admin/orders", label: "الطلبات", allowed: (u) => hasPermission(u, "orders_view") },
  { href: "/admin/whatsapp", label: "طلبات واتساب", allowed: (u) => hasPermission(u, "whatsapp_manage") },
  { href: "/admin/products", label: "المنتجات والعمولات", allowed: (u) => hasPermission(u, "products_view") },
  { href: "/admin/finance", label: "المالية", allowed: (u) => u.role === "owner" },
  { href: "/admin/payouts", label: "طلبات السحب", allowed: (u) => u.role === "owner" },
  { href: "/admin/team", label: "الفريق والصلاحيات", allowed: (u) => u.role === "owner" },
  { href: "/admin/settings", label: "الإعدادات", allowed: (u) => u.role === "owner" },
];

/** Admin section nav: only the sections this user may open. */
export function AdminNav({ user }: { user: NavUser }) {
  return (
    <nav aria-label="قائمة الإدارة" className="border-b border-white/[0.06] bg-ink-soft/60">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <ul className="flex flex-1 gap-1 overflow-x-auto">
          {LINKS.filter((l) => l.allowed(user)).map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                title={l.label}
                className="block whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-navy hover:text-azure"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <span className="hidden text-xs text-slate-400 md:inline">
          {user.fullName} • {user.role === "owner" ? "المالك" : "فريق العمل"}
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
