import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { ArticleCard } from "@/components/store/ArticleCard";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { JsonLd } from "@/components/store/JsonLd";
import { getArticle, getArticleSlugs, getLatestArticles } from "@/lib/blog/queries";
import { STORE_BRAND_NAME, STORE_URL } from "@/lib/site";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" });

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = (await getArticleSlugs()).slice(0, 50).map((a) => a.slug);
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(decodeURIComponent(slug));
  if (!article) return { title: "المقال غير موجود", robots: { index: false } };
  const url = `/blog/${article.slug}`;
  return {
    title: article.title,
    description: article.metaDescription,
    keywords: article.keywords.length ? article.keywords : undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: article.title,
      description: article.metaDescription,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      images: article.image ? [{ url: article.image, alt: article.title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.metaDescription },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const article = await getArticle(decodeURIComponent(slug));
  if (!article) notFound();
  const more = (await getLatestArticles(4)).filter((a) => a.slug !== article.slug).slice(0, 3);
  const url = `${STORE_URL}/blog/${article.slug}`;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: article.title,
          description: article.metaDescription,
          image: article.image ? [article.image] : undefined,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          inLanguage: "ar-EG",
          keywords: article.keywords.join("، ") || undefined,
          mainEntityOfPage: url,
          author: { "@type": "Organization", name: STORE_BRAND_NAME, url: STORE_URL },
          publisher: { "@type": "Organization", name: STORE_BRAND_NAME, url: STORE_URL },
        }}
      />
      <Breadcrumbs
        items={[
          { name: "الرئيسية", href: "/" },
          { name: "المدونة", href: "/blog" },
          { name: article.title, href: `/blog/${article.slug}` },
        ]}
      />
      <article className="mt-6">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            {article.category ? <span className="rounded-full bg-gold/10 px-3 py-1 font-bold text-gold">{article.category.name}</span> : null}
            <span className="inline-flex items-center gap-1">
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              <time dateTime={article.publishedAt}>{dateFmt.format(new Date(article.publishedAt))}</time>
            </span>
          </div>
          <h1 className="text-2xl font-extrabold leading-relaxed text-white sm:text-4xl sm:leading-snug">{article.title}</h1>
          {article.excerpt ? <p className="text-base leading-relaxed text-slate-300">{article.excerpt}</p> : null}
        </header>
        {article.image ? (
          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-surface">
            <Image src={article.image} alt={article.title} title={article.title} fill priority sizes="(min-width: 896px) 896px, 100vw" className="object-cover" />
          </div>
        ) : null}
        <div className="prose-store mt-8 text-base leading-loose" dangerouslySetInnerHTML={{ __html: article.html }} />
        {article.keywords.length ? (
          <ul aria-label="الوسوم" className="mt-8 flex flex-wrap gap-2">
            {article.keywords.map((k) => (
              <li key={k}>
                <Link href={`/search?q=${encodeURIComponent(k)}`} title={`ابحث عن ${k}`} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 hover:border-azure hover:text-azure">
                  #{k}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      {more.length ? (
        <section aria-labelledby="more-articles" className="mt-16">
          <h2 id="more-articles" className="mb-6 text-xl font-extrabold text-white">مقالات تانية ممكن تعجبك</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
