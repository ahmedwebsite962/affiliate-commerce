export const REF_COOKIE = "mp_ref";
export const VISITOR_COOKIE = "mp_vid";
export const REF_TO_HEADER = "x-mp-ref-to";

export function normalizeRefCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4,20}$/.test(code) ? code : null;
}

const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview|curl|wget|python|httpclient|headless|lighthouse|pingdom|monitor/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 10) return true;
  return BOT_UA.test(ua);
}

export function safeRedirectPath(to: string | null | undefined): string {
  if (!to) return "/";
  const t = to.trim();
  if (t.startsWith("/")) {
    if (t.startsWith("//") || t.includes("\\") || /[\u0000-\u001f]/.test(t)) return "/";
    return t.slice(0, 500);
  }
  return /^[\w؀-ۿ-]{1,200}$/.test(t) ? `/p/${t}` : "/";
}

export function productSlugFromPath(path: string): string | null {
  const m = /^\/p\/([^/?#]+)/.exec(path);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return null;
  }
}

export function linksActive(globalEnabled: boolean, affiliateLinkEnabled: boolean, affiliateStatus: string): boolean {
  return globalEnabled && affiliateLinkEnabled && affiliateStatus === "active";
}

/**
 * What the affiliate sees for their referral link:
 * - `active`: copyable link.
 * - `locked`: the link is shown but needs the admin's approval (request flow).
 * - `off`: links are switched off for everyone (or the affiliate is not active).
 */
export type LinkAccessState = "active" | "locked" | "off";

export function linkAccessState(globalEnabled: boolean, affiliateLinkEnabled: boolean, affiliateStatus: string): LinkAccessState {
  if (!globalEnabled || affiliateStatus !== "active") return "off";
  return affiliateLinkEnabled ? "active" : "locked";
}

export function refCookieDomain(storeHost: string): string | undefined {
  const host = storeHost.split(":")[0].toLowerCase();
  if (host === "localhost" || /^[\d.]+$/.test(host) || host.endsWith(".localhost")) return undefined;
  return `.${host.replace(/^www\./, "")}`;
}
