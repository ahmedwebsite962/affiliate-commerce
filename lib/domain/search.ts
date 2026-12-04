export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesQuery(haystack: string, query: string): boolean {
  const terms = normalizeArabic(query).split(" ").filter(Boolean);
  if (terms.length === 0) return false;
  return terms.every((t) => haystack.includes(t));
}
