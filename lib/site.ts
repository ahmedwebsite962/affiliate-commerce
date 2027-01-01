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

/** Partners platform brand (affiliate dashboard + admin). */
export const BRAND_NAME = "Magic Partners";
/** Store brand (a.com). The store and the partners platform have separate identities. */
export const STORE_BRAND_NAME = "Magic Herbal";

export function partnersUrl(path = "/"): string {
  return `${PARTNERS_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function storeUrl(path = "/"): string {
  return `${STORE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function isPartnersHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase();
  return h === PARTNERS_HOST || h.startsWith("partners.");
}
