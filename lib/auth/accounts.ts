import "server-only";
import { db } from "@/lib/db/prisma";
import { Prisma } from "@/lib/generated/prisma/client";
import { generateAffiliateCode } from "@/lib/domain/affiliate-code";

export type NewAffiliateAccount = {
  authUserId: string;
  email: string;
  fullName: string;
  phone: string;
  governorate: string;
};

export class EmailTakenError extends Error {
  constructor() {
    super("E-mail already belongs to another user row");
    this.name = "EmailTakenError";
  }
}

/**
 * Creates our `users` row + a PENDING affiliate for an existing Supabase auth user, atomically.
 * Retries on the (rare) affiliate-code collision. Throws EmailTakenError when the e-mail is
 * already used by a different user row.
 */
export async function createAffiliateAccount(input: NewAffiliateAccount): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db().$transaction(async (tx) => {
        await tx.user.create({
          data: {
            id: input.authUserId,
            email: input.email,
            fullName: input.fullName,
            phone: input.phone,
            role: "affiliate",
          },
        });
        await tx.affiliate.create({
          data: {
            userId: input.authUserId,
            code: generateAffiliateCode(),
            phone: input.phone,
            governorate: input.governorate,
            status: "pending",
          },
        });
      });
      return;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const target = JSON.stringify(e.meta ?? {});
        if (target.includes("email")) throw new EmailTakenError();
        if (target.includes("code") && attempt < 4) continue;
      }
      throw e;
    }
  }
}
