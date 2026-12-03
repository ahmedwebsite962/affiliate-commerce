import Link from "next/link";

const LINKS = [
  { href: "/admin/dashboard", label: "نظرة عامة" },
  { href: "/admin/affiliates", label: "المسوّقين" },
  { href: "/admin/orders", label: "الطلبات" },
  { href: "/admin/whatsapp", label: "طلبات واتساب" },
  { href: "/admin/products", label: "المنتجات والعمولات" },
  { href: "/admin/settings", label: "الإعدادات" },
];

/** Admin section nav (grows with each phase). */
export function AdminNav() {
  return (
    <nav aria-label="قائمة الإدارة" className="border-b border-white/[0.06] bg-ink-soft/60">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="block whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-navy hover:text-azure"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
