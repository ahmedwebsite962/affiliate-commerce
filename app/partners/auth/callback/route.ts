import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db/prisma";
import { homePathFor } from "@/lib/auth/roles";
import { partnersUrl } from "@/lib/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * OAuth return URL (public path /auth/callback on the partners domain).
 * Exchanges the PKCE code for a session, then routes the user:
 * known + active → their home; disabled → /login; first Google sign-in → /complete-profile.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(partnersUrl("/login?error=google"));

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("[google] code exchange failed", error?.code ?? error?.message);
    return NextResponse.redirect(partnersUrl("/login?error=google"));
  }

  const user = await db().user.findUnique({
    where: { id: data.user.id },
    select: { role: true, isActive: true, affiliate: { select: { status: true } } },
  });
  if (!user) return NextResponse.redirect(partnersUrl("/complete-profile"));
  if (!user.isActive) {
    await supabase.auth.signOut();
    return NextResponse.redirect(partnersUrl("/login?error=disabled"));
  }
  return NextResponse.redirect(partnersUrl(homePathFor(user.role, user.affiliate?.status ?? null)));
}
