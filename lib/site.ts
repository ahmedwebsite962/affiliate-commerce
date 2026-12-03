/**
 * Public site URLs (safe on client and server).
 * Store = a.com, Partners = partners.a.com. Used for canonical URLs, metadataBase
 * and cross-domain links (store footer → partners landing).
 */
function normalizeHost(host: string | undefined, fallback: string): string {
  return (host ?? fallback).trim().toLowerCase();
}

export const STORE_HOST = normalizeHost(process.env.NEXT_PUBLIC_STORE_HOST, "localhost:3000");
export const PARTNERS_HOST = normalizeHost(
  process.env.NEXT_PUBLIC_PARTNERS_HOST,
  "partners.localhost:3000",
);

const protocol = STORE_HOST.startsWith("localhost") ? "http" : "https";

export const STORE_URL = `${protocol}://${STORE_HOST}`;
export const PARTNERS_URL = `${protocol}://${PARTNERS_HOST}`;

export const BRAND_NAME = "Magic Partners";

/** Absolute URL on the partners domain, e.g. partnersUrl("/register"). */
export function partnersUrl(path = "/"): string {
  return `${PARTNERS_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Absolute URL on the store domain, e.g. storeUrl("/p/serum"). */
export function storeUrl(path = "/"): string {
  return `${STORE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Is this request host the partners domain? (`partners.` prefix or exact match) */
export function isPartnersHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase();
  return h === PARTNERS_HOST || h.startsWith("partners.");
}
