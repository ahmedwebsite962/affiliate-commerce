import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/prisma";

export const STORE_CONTACT_TAG = "store-contact";

export type StoreContact = {
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
};

export async function getStoreContact(): Promise<StoreContact> {
  "use cache";
  cacheTag(STORE_CONTACT_TAG);
  cacheLife("days");
  const s = await db().settings.findUnique({
    where: { id: 1 },
    select: { supportPhone: true, supportEmail: true, ownerWhatsapp: true, instagramUrl: true, facebookUrl: true, tiktokUrl: true },
  });
  return {
    phone: s?.supportPhone ?? null,
    email: s?.supportEmail ?? null,
    whatsapp: s?.ownerWhatsapp ?? null,
    instagram: s?.instagramUrl ?? null,
    facebook: s?.facebookUrl ?? null,
    tiktok: s?.tiktokUrl ?? null,
  };
}
