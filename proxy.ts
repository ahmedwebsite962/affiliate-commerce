import { NextResponse, type NextRequest } from "next/server";
import { REF_TO_HEADER } from "@/lib/domain/attribution";
import { isPartnersHost } from "@/lib/site";
import { refreshSupabaseSession } from "@/lib/supabase/proxy-session";

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const { pathname } = request.nextUrl;
  const isInternalPartnersPath = pathname === "/partners" || pathname.startsWith("/partners/");

  if (isPartnersHost(host)) {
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

  if (isInternalPartnersPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }

  const refLink = /^\/r\/([^/]+)\/?$/.exec(pathname);
  if (refLink) {
    const url = request.nextUrl.clone();
    url.pathname = `/api/r/${refLink[1]}`;
    return NextResponse.rewrite(url);
  }
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref) {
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
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|webm|woff2?|txt|xml|json|webmanifest)$).*)",
  ],
};
