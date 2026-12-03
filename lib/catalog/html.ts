import sanitizeHtml from "sanitize-html";

/** Allow-list sanitizer for product descriptions coming from EasyOrders. */
export function sanitizeDescription(html: string | null): string | null {
  if (!html) return null;
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "span"],
    allowedAttributes: {},
    // Headings inside descriptions must not compete with the page <h1>.
    transformTags: { h1: "h2" },
  }).trim();
  return clean.replace(/<p>\s*(<br\s*\/?>)?\s*<\/p>/g, "") || null;
}

/** Plain text from HTML, whitespace-collapsed, truncated on a word boundary. */
export function plainExcerpt(html: string | null, max = 160): string {
  if (!html) return "";
  const text = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
