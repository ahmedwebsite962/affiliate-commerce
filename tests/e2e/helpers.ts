import type { Page } from "@playwright/test";

export const PORT = Number(process.env.E2E_PORT ?? 3100);
export const PARTNERS = `http://partners.localhost:${PORT}`;

export async function seoAudit(page: Page) {
  return page.evaluate(() => {
    const imgs = [...document.querySelectorAll("img")].filter((i) => !i.closest("[aria-hidden='true']"));
    const links = [...document.querySelectorAll("a[href]")];
    return {
      title: document.title,
      description: document.querySelector("meta[name='description']")?.getAttribute("content") ?? "",
      canonical: document.querySelector("link[rel='canonical']")?.getAttribute("href") ?? "",
      robots: document.querySelector("meta[name='robots']")?.getAttribute("content") ?? "",
      h1: document.querySelectorAll("h1").length,
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      imgsMissingAlt: imgs.filter((i) => !i.hasAttribute("alt")).map((i) => i.src),
      imgsMissingTitle: imgs.filter((i) => (i.getAttribute("alt") ?? "") !== "" && !i.title).map((i) => i.src),
      linksMissingTitle: links
        .filter((a) => !a.getAttribute("title") && !a.getAttribute("aria-label"))
        .map((a) => a.getAttribute("href")),
    };
  });
}
