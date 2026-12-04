import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/lib/json-ld";

describe("serializeJsonLd", () => {
  it("cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toMatch(/<|>/);
    expect(JSON.parse(out)).toEqual({ name: "</script><script>alert(1)</script>" });
  });

  it("escapes ampersands and line separators but keeps Arabic", () => {
    const out = serializeJsonLd({ name: "كريم & لوشن\u2028" });
    expect(out).toContain("كريم");
    expect(out).not.toContain("&");
    expect(out).not.toContain("\u2028");
    expect(JSON.parse(out).name).toBe("كريم & لوشن\u2028");
  });
});
