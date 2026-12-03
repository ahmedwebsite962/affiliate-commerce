/** Pure attribution helpers (link clicks, ref cookie). No I/O. */

export const REF_COOKIE = "mp_ref";
export const VISITOR_COOKIE = "mp_vid";
/** Internal header: destination path for ?ref= links (set by proxy.ts). */
export const REF_TO_HEADER = "x-mp-ref-to";

/** Affiliate codes are stored uppercase: "MP" + alphanumerics. */
export function normalizeRefCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4,20}$/.test(code) ? code : null;
}

const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview|curl|wget|python|httpclient|headless|lighthouse|pingdom|monitor/i;

/** Crawlers and link-preview fetchers must never create clicks or cookies. */
export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 10) return true;
  return BOT_UA.test(ua);
}

/**
 * Where to send the visitor after a click. Accepts an internal path ("/p/x") or a product slug ("x").
 * Anything else (absolute URLs, "//evil.com", backslashes) falls back to "/" — no open redirects.
 */
export function safeRedirectPath(to: string | null | undefined): string {
  if (!to) return "/";
  const t = to.trim();
  if (t.startsWith("/")) {
    if (t.startsWith("//") || t.includes("\\") || /[\u0000-\u001f]/.test(t)) return "/";
    return t.slice(0, 500);
  }
  return /^[\w؀-ۿ-]{1,200}$/.test(t) ? `/p/${t}` : "/";
}

/** Product slug from a store path, if the path is a product page. */
export function productSlugFromPath(path: string): string | null {
  const m = /^\/p\/([^/?#]+)/.exec(path);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return null;
  }
}

/** A link works only when the global switch AND the affiliate's own switch are on. */
export function linksActive(globalEnabled: boolean, affiliateLinkEnabled: boolean, affiliateStatus: string): boolean {
  return globalEnabled && affiliateLinkEnabled && affiliateStatus === "active";
}

/** Cookie domain shared by a.com and www.a.com (none for localhost / IPs / ports). */
export function refCookieDomain(storeHost: string): string | undefined {
  const host = storeHost.split(":")[0].toLowerCase();
  if (host === "localhost" || /^[\d.]+$/.test(host) || host.endsWith(".localhost")) return undefined;
  return `.${host.replace(/^www\./, "")}`;
}
