/**
 * Promote/demote a user that already registered through Supabase Auth.
 *   npm run user:set-role -- owner@mail.com owner
 * Creates the `users` row if the auth user exists but has no row yet.
 */
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "../lib/generated/prisma/client";
import { Role } from "../lib/generated/prisma/enums";

loadEnv({ path: ".env.local" });

async function main(): Promise<void> {
  const [email, roleArg] = process.argv.slice(2);
  const roles = Object.values(Role) as string[];
  if (!email || !roleArg || !roles.includes(roleArg)) {
    throw new Error(`Usage: npm run user:set-role -- <email> <${roles.join("|")}>`);
  }
  const role = roleArg as Role;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url || !serviceKey || !dbUrl) throw new Error("Supabase URL, service role key and DB URL are required");

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: dbUrl }) });

  try {
    let authUserId: string | null = null;
    for (let page = 1; !authUserId; page++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      authUserId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id ?? null;
      if (data.users.length < 200) break;
    }
    if (!authUserId) throw new Error(`No Supabase auth user with email ${email}. Register first.`);

    const before = await prisma.user.findUnique({ where: { id: authUserId } });
    const user = await prisma.user.upsert({
      where: { id: authUserId },
      update: { role },
      create: { id: authUserId, email: email.toLowerCase(), fullName: email.split("@")[0], role },
    });
    await prisma.auditLog.create({
      data: {
        action: "user.set_role",
        entityType: "user",
        entityId: user.id,
        before: before ? { role: before.role } : undefined,
        after: { role },
        reason: "CLI scripts/set-role.ts",
      },
    });
    console.log(`✓ ${email} is now ${role}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
