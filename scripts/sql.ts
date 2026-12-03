/** Dev helper: run one SQL statement against DATABASE_URL.  npx tsx scripts/sql.ts "select 1" */
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

loadEnv({ path: ".env.local" });

async function main(): Promise<void> {
  const sql = process.argv[2];
  if (!sql) throw new Error('Usage: npx tsx scripts/sql.ts "<sql>"');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });
  try {
    console.log(await prisma.$queryRawUnsafe(sql));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
