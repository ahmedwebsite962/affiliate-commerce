import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";
import { requireSupabasePublicConfig } from "./config";

/**
 * Service-role Supabase client (auth admin API). Server-only: bypasses RLS and can manage users.
 * Never import from client code, never log the key.
 */
export function supabaseAdmin() {
  const { url } = requireSupabasePublicConfig();
  const key = serverEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
