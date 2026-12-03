import "server-only";
import { db } from "@/lib/db/prisma";

export type AppSettings = NonNullable<Awaited<ReturnType<typeof loadSettings>>>;

function loadSettings() {
  return db().settings.findUnique({ where: { id: 1 } });
}

/** The single settings row (seeded). Uncached: money/attribution decisions need the live value. */
export async function getSettings() {
  const s = await loadSettings();
  if (!s) throw new Error("Settings row missing — run `npm run db:seed`.");
  return s;
}
