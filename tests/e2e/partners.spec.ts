import { expect, test } from "@playwright/test";
import { PARTNERS, PORT, seoAudit } from "./helpers";

test.describe("partners", () => {
  test("landing page renders on the partners host", async ({ page }) => {
    const res = await page.goto(`${PARTNERS}/`);
    expect(res?.status()).toBe(200);
    const seo = await seoAudit(page);
    expect(seo.h1).toBe(1);
    expect(seo.imgsMissingAlt).toEqual([]);
    expect(seo.linksMissingTitle).toEqual([]);
  });

  test("login page is noindex and offers Google sign-in", async ({ page }) => {
    await page.goto(`${PARTNERS}/login`);
    expect((await seoAudit(page)).robots).toContain("noindex");
    await expect(page.getByRole("button", { name: /جوجل|Google/ })).toBeVisible();
  });

  for (const path of ["/dashboard", "/wallet", "/catalog", "/admin/dashboard", "/admin/payouts", "/admin/settings"]) {
    test(`${path} requires sign-in`, async ({ page }) => {
      await page.goto(`${PARTNERS}${path}`);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  test("internal /partners paths are normalized on the partners host", async ({ request }) => {
    const res = await request.get("/partners/login", { maxRedirects: 0, headers: { host: `partners.localhost:${PORT}` } });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toMatch(/\/login$/);
  });
});

test.describe("api", () => {
  test("cron endpoints reject missing or wrong secrets", async ({ request }) => {
    for (const path of ["/api/cron/reconcile", "/api/cron/sync-products"]) {
      expect((await request.get(path)).status()).toBe(401);
      expect((await request.get(path, { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
    }
  });

  test("webhook rejects unsigned calls", async ({ request }) => {
    const res = await request.post("/api/webhooks/easyorders", { data: { id: "1", status: "pending" } });
    expect([401, 503]).toContain(res.status());
    const wrong = await request.post("/api/webhooks/easyorders", {
      data: { id: "1" },
      headers: { secret: "wrong" },
    });
    expect([401, 503]).toContain(wrong.status());
  });
});
