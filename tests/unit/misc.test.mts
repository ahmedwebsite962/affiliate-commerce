import { describe, expect, it } from "vitest";
import { cairoMidnight, parsePeriod, periodRange } from "@/lib/domain/period";
import { matchesQuery, normalizeArabic } from "@/lib/domain/search";
import { parseWhatsappRef, toInternationalEg, waMeUrl, whatsappRef } from "@/lib/domain/whatsapp";

describe("period", () => {
  it("starts days at Cairo midnight", () => {
    const d = cairoMidnight(2026, 1, 15);
    expect(d.toISOString()).toBe("2026-01-14T22:00:00.000Z");
  });

  it("computes ranges in Cairo time", () => {
    const now = new Date("2026-03-10T23:30:00Z");
    expect(periodRange("today", now).gte?.toISOString()).toBe("2026-03-10T22:00:00.000Z");
    expect(periodRange("month", now).gte?.toISOString()).toBe("2026-02-28T22:00:00.000Z");
    expect(periodRange("all", now)).toEqual({});
  });

  it("makes custom ranges end-inclusive and ignores garbage", () => {
    const r = periodRange("custom", new Date(), { from: "2026-01-01", to: "2026-01-31" });
    expect(r.gte?.toISOString()).toBe("2025-12-31T22:00:00.000Z");
    expect(r.lt?.toISOString()).toBe("2026-01-31T22:00:00.000Z");
    expect(periodRange("custom", new Date(), { from: "2026-13-01" })).toEqual({});
  });

  it("defaults unknown periods to month", () => {
    expect(parsePeriod("week")).toBe("week");
    expect(parsePeriod("hack")).toBe("month");
    expect(parsePeriod(undefined)).toBe("month");
  });
});

describe("search", () => {
  it("normalizes Arabic letter variants and diacritics", () => {
    expect(normalizeArabic("  كريمُ  الأطفال ")).toBe("كريم الاطفال");
    expect(normalizeArabic("مرطّبة")).toBe("مرطبه");
    expect(normalizeArabic("مستشفى")).toBe("مستشفي");
  });

  it("requires every term", () => {
    const hay = normalizeArabic("سيروم فيتامين سي للبشرة");
    expect(matchesQuery(hay, "فيتامين البشره")).toBe(false);
    expect(matchesQuery(hay, "سيروم للبشره")).toBe(true);
    expect(matchesQuery(hay, "   ")).toBe(false);
  });
});

describe("whatsapp", () => {
  it("round-trips refs", () => {
    expect(parseWhatsappRef(whatsappRef(42))).toBe(42);
    expect(parseWhatsappRef("wa42")).toBe(42);
    expect(parseWhatsappRef("WA-x")).toBeNull();
  });

  it("normalizes Egyptian mobiles", () => {
    expect(toInternationalEg("010 1234 5678")).toBe("201012345678");
    expect(toInternationalEg("+201112345678")).toBe("201112345678");
    expect(toInternationalEg("0131234567")).toBeNull();
  });

  it("encodes the message", () => {
    expect(waMeUrl("+20 100", "a b&c")).toBe("https://wa.me/20100?text=a%20b%26c");
  });
});
