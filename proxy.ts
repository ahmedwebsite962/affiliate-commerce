import { NextResponse, type NextRequest } from "next/server";
import { REF_TO_HEADER } from "@/lib/domain/attribution";
import { isPartnersHost } from "@/lib/site";
import { refreshSupabaseSession } from "@/lib/supabase/proxy-session";

/**
 * One project, two domains:
 * - partners.<domain>/x  → rewritten to the internal /partners/x routes
 * - <domain>/partners/x  → redirected to / (partners routes are not reachable on the store)
 * - everything else      → the (store) route group
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const { pathname } = request.nextUrl;
  const isInternalPartnersPath = pathname === "/partners" || pathname.startsWith("/partners/");

  if (isPartnersHost(host)) {
    // partners.a.com/partners/x → partners.a.com/x (keep public URLs clean)
    if (isInternalPartnersPath) {
      const url = request.nextUrl.clone();
      url.pathname = pathname.replace(/^\/partners/, "") || "/";
      return NextResponse.redirect(url, 308);
    }

    return refreshSupabaseSession(request, (req) => {
      const url = req.nextUrl.clone();
      url.pathname = `/partners${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(url, { request: { headers: req.headers } });
    });
  }

  // Store domain: internal partners routes are off-limits.
  if (isInternalPartnersPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }

  // Affiliate links: /r/<CODE>?to=<slug> and any store URL with ?ref=<CODE> → click tracking handler.
  const refLink = /^\/r\/([^/]+)\/?$/.exec(pathname);
  if (refLink) {
    const url = request.nextUrl.clone();
    url.pathname = `/api/r/${refLink[1]}`;
    return NextResponse.rewrite(url);
  }
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref) {
    // Rewrites keep the ORIGINAL query string, so pass the clean destination in a header.
    // (The handler still runs it through safeRedirectPath — a spoofed header only affects its sender.)
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("ref");
    const url = request.nextUrl.clone();
    url.pathname = `/api/r/${encodeURIComponent(ref)}`;
    const headers = new Headers(request.headers);
    headers.set(REF_TO_HEADER, `${clean.pathname}${clean.search}`);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except API routes, Next internals and files with an extension.
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|webm|woff2?|txt|xml|json|webmanifest)$).*)",
  ],
};
