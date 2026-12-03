import sanitizeHtml from "sanitize-html";

/** Allow-list sanitizer for blog article bodies (richer than product descriptions). */
export function sanitizeArticle(html: string | null | undefined): string {
  if (!html) return "";
  const clean = sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h2", "h3", "h4", "blockquote",
      "span", "a", "img", "figure", "figcaption", "hr", "table", "thead", "tbody", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "title", "rel", "target"],
      img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
    },
    allowedSchemes: ["https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: {
      // The page owns the only <h1>.
      h1: "h2",
      a: (tagName, attribs) => {
        const external = /^https?:\/\//.test(attribs.href ?? "");
        return {
          tagName,
          attribs: external ? { ...attribs, rel: "noopener noreferrer", target: "_blank" } : attribs,
        };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async", alt: attribs.alt ?? "" } }),
    },
  }).trim();
  return clean.replace(/<p>\s*(<br\s*\/?>)?\s*<\/p>/g, "");
}
