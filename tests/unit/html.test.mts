import { describe, expect, it } from "vitest";
import { plainExcerpt, sanitizeDescription } from "@/lib/catalog/html";
import { sanitizeArticle } from "@/lib/blog/html";

describe("sanitizeDescription", () => {
  it("strips scripts, handlers and links", () => {
    const out = sanitizeDescription('<p onclick="x()">مرطب <script>alert(1)</script><a href="javascript:x">هنا</a><img src=x onerror=alert(1)></p>');
    expect(out).toBe("<p>مرطب هنا</p>");
  });

  it("drops empty paragraphs and returns null for nothing", () => {
    expect(sanitizeDescription("<p><br></p>")).toBeNull();
    expect(sanitizeDescription(null)).toBeNull();
  });

  it("builds a plain excerpt", () => {
    expect(plainExcerpt("<p>a &amp; b</p>")).toBe("a & b");
    expect(plainExcerpt("كلمة ".repeat(100), 20).endsWith("…")).toBe(true);
  });
});

describe("sanitizeArticle", () => {
  it("blocks dangerous schemes and handlers", () => {
    const out = sanitizeArticle('<a href="javascript:alert(1)">x</a><img src="http://x/a.png" onerror="y"><iframe src="https://e"></iframe>');
    expect(out).not.toMatch(/javascript|onerror|iframe|http:\/\//);
  });

  it("hardens external links and lazy-loads images", () => {
    const out = sanitizeArticle('<a href="https://e.com">e</a><img src="https://e.com/a.png">');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('loading="lazy"');
    expect(out).toContain('alt=""');
  });
});
