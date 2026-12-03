import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { STORE_URL } from "@/lib/site";
import { JsonLd } from "./JsonLd";

export type Crumb = { name: string; href: string };

/** Visible breadcrumbs + BreadcrumbList JSON-LD. Last crumb is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item: `${STORE_URL}${c.href}`,
          })),
        }}
      />
      <nav aria-label="مسار التصفح" className="text-xs text-slate-400">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((c, i) => {
            const last = i === items.length - 1;
            return (
              <li key={c.href} className="flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className="line-clamp-1 max-w-[60vw] text-slate-300">
                    {c.name}
                  </span>
                ) : (
                  <>
                    <Link href={c.href} title={c.name} className="transition-colors hover:text-azure">
                      {c.name}
                    </Link>
                    <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5 text-slate-600" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
