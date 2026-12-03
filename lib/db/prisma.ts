import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Single Prisma client per server process (survives dev hot reloads).
 * Uses the pooled DATABASE_URL (Supabase pgbouncer/supavisor) at runtime.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  }
  // Small pools suit serverless + Supabase pooler; override with DATABASE_POOL_MAX.
  const max = Number(process.env.DATABASE_POOL_MAX ?? 5);
  const adapter = new PrismaPg({ connectionString, max: Number.isFinite(max) && max > 0 ? max : 5 });
  return new PrismaClient({ adapter });
}

export function db(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createClient();
  }
  return globalForPrisma.prisma;
}

export type { PrismaClient };
