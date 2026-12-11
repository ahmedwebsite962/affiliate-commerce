import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  }
  const max = Number(process.env.DATABASE_POOL_MAX ?? 5);
  const adapter = new PrismaPg({ connectionString, max: Number.isFinite(max) && max > 0 ? max : 5 });
  // Prisma's default maxWait (2s) is too tight for a cold pooler connection (serverless cold start,
  // slow network): transactions then fail before they even start.
  return new PrismaClient({ adapter, transactionOptions: { maxWait: 10_000, timeout: 20_000 } });
}

export function db(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createClient();
  }
  return globalForPrisma.prisma;
}

export type { PrismaClient };
