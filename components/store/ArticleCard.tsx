import Image from "next/image";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import type { ArticleCard as ArticleCardData } from "@/lib/blog/queries";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

export function ArticleCard({ article, priority = false }: { article: ArticleCardData; priority?: boolean }) {
  const href = `/blog/${article.slug}`;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] transition-colors hover:border-gold/40">
      <Link href={href} title={article.title} className="relative block aspect-[16/10] overflow-hidden bg-surface" tabIndex={-1} aria-hidden="true">
        {article.image ? (
          <Image
            src={article.image}
            alt={article.title}
            title={article.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          {article.category ? <span className="rounded-full bg-gold/10 px-2.5 py-0.5 font-bold text-gold">{article.category.name}</span> : null}
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
            <time dateTime={article.publishedAt}>{dateFmt.format(new Date(article.publishedAt))}</time>
          </span>
        </div>
        <h3 className="text-base font-extrabold leading-relaxed text-white">
          <Link href={href} title={article.title} className="hover:text-gold focus-visible:text-gold">
            {article.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-slate-400">{article.excerpt}</p>
        <Link href={href} title={`اقرأ: ${article.title}`} className="mt-auto pt-2 text-sm font-bold text-azure hover:text-gold">
          اقرأ المقال ←
        </Link>
      </div>
    </article>
  );
}
