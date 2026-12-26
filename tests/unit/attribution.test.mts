import { describe, expect, it } from "vitest";
import {
  isBotUserAgent,
  linkAccessState,
  linksActive,
  normalizeRefCode,
  productSlugFromPath,
  refCookieDomain,
  safeRedirectPath,
} from "@/lib/domain/attribution";
import { generateAffiliateCode, normalizeAffiliateCode } from "@/lib/domain/affiliate-code";

describe("attribution", () => {
  it("normalizes ref codes", () => {
    expect(normalizeRefCode(" mpabc123 ")).toBe("MPABC123");
    expect(normalizeRefCode("ab")).toBeNull();
    expect(normalizeRefCode("MP-123")).toBeNull();
    expect(normalizeRefCode("<script>")).toBeNull();
    expect(normalizeRefCode(null)).toBeNull();
  });

  it("blocks open redirects", () => {
    expect(safeRedirectPath("//evil.com")).toBe("/");
    expect(safeRedirectPath("/\\evil.com")).toBe("/");
    expect(safeRedirectPath("https://evil.com")).toBe("/");
    expect(safeRedirectPath("/p/x\n")).toBe("/p/x");
    expect(safeRedirectPath("/p/a\u0000b")).toBe("/");
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/");
    expect(safeRedirectPath(null)).toBe("/");
  });

  it("keeps safe internal paths and expands bare slugs", () => {
    expect(safeRedirectPath("/p/serum?x=1")).toBe("/p/serum?x=1");
    expect(safeRedirectPath("vitamin-c")).toBe("/p/vitamin-c");
    expect(safeRedirectPath("سيروم-فيتامين")).toBe("/p/سيروم-فيتامين");
  });

  it("detects bots", () => {
    expect(isBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBotUserAgent("WhatsApp/2.23.20.0")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36")).toBe(false);
  });

  it("extracts product slugs", () => {
    expect(productSlugFromPath("/p/Serum-1?x")).toBe("serum-1");
    expect(productSlugFromPath("/p/%D8%B3")).toBe("س");
    expect(productSlugFromPath("/p/%E0%A4%A")).toBeNull();
    expect(productSlugFromPath("/cart")).toBeNull();
  });

  it("requires every switch for links", () => {
    expect(linksActive(true, true, "active")).toBe(true);
    expect(linksActive(false, true, "active")).toBe(false);
    expect(linksActive(true, false, "active")).toBe(false);
    expect(linksActive(true, true, "suspended")).toBe(false);
  });

  it("locks the link until the admin approves it", () => {
    expect(linkAccessState(true, true, "active")).toBe("active");
    expect(linkAccessState(true, false, "active")).toBe("locked");
    expect(linkAccessState(false, false, "active")).toBe("off");
    expect(linkAccessState(false, true, "active")).toBe("off");
    expect(linkAccessState(true, false, "suspended")).toBe("off");
  });

  it("scopes the ref cookie to the apex domain", () => {
    expect(refCookieDomain("www.a.com")).toBe(".a.com");
    expect(refCookieDomain("a.com:443")).toBe(".a.com");
    expect(refCookieDomain("localhost:3000")).toBeUndefined();
    expect(refCookieDomain("127.0.0.1")).toBeUndefined();
  });

  it("generates codes that survive normalization", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateAffiliateCode();
      expect(code).toMatch(/^MP[A-Z2-9]{6}$/);
      expect(normalizeAffiliateCode(code.toLowerCase())).toBe(code);
      expect(normalizeRefCode(code)).toBe(code);
    }
  });
});
