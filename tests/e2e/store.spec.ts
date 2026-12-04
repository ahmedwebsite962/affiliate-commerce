import { expect, test } from "@playwright/test";
import { seoAudit } from "./helpers";

test.describe("store", () => {
  test("home page is RTL Arabic with complete SEO", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    const seo = await seoAudit(page);
    expect(seo.lang).toBe("ar");
    expect(seo.dir).toBe("rtl");
    expect(seo.title.length).toBeGreaterThan(5);
    expect(seo.description.length).toBeGreaterThan(30);
    expect(seo.canonical).toMatch(/^https?:\/\//);
    expect(seo.h1).toBe(1);
    expect(seo.imgsMissingAlt).toEqual([]);
    expect(seo.imgsMissingTitle).toEqual([]);
    expect(seo.linksMissingTitle).toEqual([]);
  });

  test("sends security headers", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("product page has SEO, valid JSON-LD and can be added to the cart", async ({ page }) => {
    await page.goto("/");
    const href = await page.locator("a[href^='/p/']").first().getAttribute("href");
    test.skip(!href, "no products in the catalog");
    await page.goto(href!);
    const seo = await seoAudit(page);
    expect(seo.h1).toBe(1);
    expect(seo.canonical).toContain("/p/");
    expect(seo.imgsMissingAlt).toEqual([]);
    expect(seo.imgsMissingTitle).toEqual([]);

    const blocks = await page.locator("script[type='application/ld+json']").allTextContents();
    expect(blocks.length).toBeGreaterThan(0);
    for (const b of blocks) {
      expect(b).not.toContain("</");
      expect(() => JSON.parse(b)).not.toThrow();
    }

    const add = page.getByRole("button", { name: /أضف للسلة|اضف للسلة|أضف إلى السلة/ }).first();
    if (await add.isEnabled().catch(() => false)) {
      await add.click();
      await page.goto("/cart");
      await expect(page.locator("main")).not.toContainText("السلة فاضية");
    }
  });

  test("search works with Arabic input", async ({ page }) => {
    const res = await page.goto(`/search?q=${encodeURIComponent("كريم")}`);
    expect(res?.status()).toBe(200);
    const seo = await seoAudit(page);
    expect(seo.robots).toContain("noindex");
  });

  test("internal partners paths are not reachable from the store host", async ({ request }) => {
    const res = await request.get("/partners/admin/dashboard", { maxRedirects: 0 });
    expect([307, 308]).toContain(res.status());
    expect(res.headers().location).toMatch(/\/$/);
  });

  test("an invalid ref link redirects without attribution", async ({ request }) => {
    const res = await request.get("/r/%3Cx%3E", { maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers()["set-cookie"] ?? "").not.toContain("mp_ref=");
  });

  test("ref redirects never leave the site", async ({ request }) => {
    const res = await request.get("/api/r/NOPE1234?to=//evil.com", {
      maxRedirects: 0,
      headers: { "user-agent": "Googlebot/2.1" },
    });
    expect(res.status()).toBe(302);
    expect(new URL(res.headers().location).hostname).toBe("localhost");
  });

  test("unknown products render a noindex not-found page", async ({ page }) => {
    await page.goto("/p/this-product-does-not-exist-xyz");
    await expect(page.locator("meta[name='robots'][content*='noindex']").first()).toBeAttached();
    await expect(page.locator("script[type='application/ld+json']")).toHaveCount(0);
  });

  test("robots and sitemap are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toMatch(/sitemap/i);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });

  test("order tracking rejects unknown orders", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel(/الموبايل/).fill("01000000000");
    await page.getByLabel(/رقم الطلب/).fill("NOPE-999999");
    await page.getByRole("button", { name: /تتب/ }).click();
    await expect(page.getByText(/مفيش طلب بالبيانات دي/)).toBeVisible();
  });
});
