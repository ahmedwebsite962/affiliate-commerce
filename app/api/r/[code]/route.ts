import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { recordClick } from "@/lib/attribution/clicks";
import {
  REF_COOKIE,
  REF_TO_HEADER,
  VISITOR_COOKIE,
  isBotUserAgent,
  normalizeRefCode,
  refCookieDomain,
  safeRedirectPath,
} from "@/lib/domain/attribution";
import { STORE_HOST } from "@/lib/site";

/**
 * Affiliate link entry: a.com/r/<CODE>?to=<slug|path> and a.com/<any>?ref=<CODE> (both rewritten
 * here by proxy.ts). Logs the click, sets the 30-day httpOnly ref cookie (last click wins) and
 * redirects to the clean URL. Invalid/disabled links still redirect, just without attribution.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/r/[code]">): Promise<NextResponse> {
  const { code: rawCode } = await ctx.params;
  const target = safeRedirectPath(request.headers.get(REF_TO_HEADER) ?? request.nextUrl.searchParams.get("to"));
  const response = NextResponse.redirect(new URL(target, request.nextUrl.origin), 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex");

  const code = normalizeRefCode(rawCode);
  const ua = request.headers.get("user-agent");
  if (!code || isBotUserAgent(ua)) return response;

  const existingVisitor = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = existingVisitor && /^[0-9a-f-]{36}$/i.test(existingVisitor) ? existingVisitor : randomUUID();
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "0.0.0.0";

  let click: Awaited<ReturnType<typeof recordClick>> = null;
  try {
    click = await recordClick({
      code,
      path: target,
      visitorId,
      ip,
      userAgent: ua,
      referer: request.headers.get("referer"),
    });
  } catch (e) {
    console.error("[ref] click failed", e instanceof Error ? e.message : e);
  }

  const domain = refCookieDomain(STORE_HOST);
  const secure = request.nextUrl.protocol === "https:";
  if (!existingVisitor || existingVisitor !== visitorId) {
    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true, secure, sameSite: "lax", path: "/", domain, maxAge: 365 * 86_400,
    });
  }
  if (click) {
    response.cookies.set(REF_COOKIE, click.clickId, {
      httpOnly: true, secure, sameSite: "lax", path: "/", domain, maxAge: click.cookieDays * 86_400,
    });
  }
  return response;
}
