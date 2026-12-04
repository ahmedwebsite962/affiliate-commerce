import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  EASYORDERS_API_KEY: z.string().min(1),
  EASYORDERS_API_BASE: z.url().default("https://api.easy-orders.net/api/v1/external-apps"),
  EASYORDERS_STOREFRONT_ORIGIN: z.union([z.url(), z.literal("")]).default(""),
  EASYORDERS_WEBHOOK_SECRET: z.string().default(""),
  DATABASE_URL: z.string().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(""),
  CRON_SECRET: z.string().default(""),
  IP_HASH_SALT: z.string().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid server environment: ${missing}`);
  }
  cached = parsed.data;
  return cached;
}
