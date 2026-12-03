import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicConfig } from "./config";

/**
 * Refreshes the Supabase auth cookies on every partners request, then lets
 * `buildResponse` produce the final response (rewrite/next) carrying them.
 * Authorization is NOT decided here — pages/actions check roles themselves.
 */
export async function refreshSupabaseSession(
  request: NextRequest,
  buildResponse: (request: NextRequest) => NextResponse,
): Promise<NextResponse> {
  const cfg = supabasePublicConfig();
  let response = buildResponse(request);
  if (!cfg) return response;

  const supabase = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = buildResponse(request);
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Touch the session so expired access tokens get refreshed.
  await supabase.auth.getUser();
  return response;
}
