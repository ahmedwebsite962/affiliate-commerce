import { expect, test } from "@playwright/test";

test("floating WhatsApp button opens a chat with the store number", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("link", { name: "كلمنا على واتساب" });
  test.skip((await button.count()) === 0, "store WhatsApp number is not set");
  await expect(button).toBeVisible();
  const href = await button.getAttribute("href");
  expect(href).toMatch(/^https:\/\/wa\.me\/20\d{10}\?text=/);
  expect(await button.getAttribute("target")).toBe("_blank");
});
