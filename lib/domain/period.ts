/** Reporting periods in Egypt time (Africa/Cairo, DST-aware). Pure. */

export const PERIODS = ["today", "week", "month", "all", "custom"] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABEL: Record<Period, string> = {
  today: "النهارده",
  week: "آخر 7 أيام",
  month: "الشهر ده",
  all: "الكل",
  custom: "فترة مخصصة",
};

const TZ = "Africa/Cairo";
const DAY = 86_400_000;

/** Minutes east of UTC for Cairo at instant `d` (120 or 180). */
export function cairoOffsetMinutes(d: Date): number {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
      .formatToParts(d)
      .find((p) => p.type === "timeZoneName")?.value ?? "GMT+02:00";
  const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name);
  if (!m) return 120;
  const sign = m[1] === "-" ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

function cairoYmd(d: Date): { y: number; m: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), day: get("day") };
}

/** UTC instant of 00:00 Cairo time on the given Cairo calendar date. */
export function cairoMidnight(y: number, m: number, day: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, day));
  return new Date(guess.getTime() - cairoOffsetMinutes(guess) * 60_000);
}

function parseYmd(s: string | undefined): { y: number; m: number; day: number } | null {
  const r = s ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!r) return null;
  const [y, m, day] = [Number(r[1]), Number(r[2]), Number(r[3])];
  if (m < 1 || m > 12 || day < 1 || day > 31) return null;
  return { y, m, day };
}

export type DateRange = { gte?: Date; lt?: Date };

/** Half-open [gte, lt) range for a period. Invalid custom input falls back to "all". */
export function periodRange(period: Period, now: Date, custom?: { from?: string; to?: string }): DateRange {
  const t = cairoYmd(now);
  const todayStart = cairoMidnight(t.y, t.m, t.day);
  switch (period) {
    case "today":
      return { gte: todayStart };
    case "week":
      return { gte: new Date(todayStart.getTime() - 6 * DAY) };
    case "month":
      return { gte: cairoMidnight(t.y, t.m, 1) };
    case "custom": {
      const from = parseYmd(custom?.from);
      const to = parseYmd(custom?.to);
      if (!from && !to) return {};
      return {
        gte: from ? cairoMidnight(from.y, from.m, from.day) : undefined,
        lt: to ? new Date(cairoMidnight(to.y, to.m, to.day).getTime() + DAY) : undefined,
      };
    }
    default:
      return {};
  }
}

export function parsePeriod(raw: unknown): Period {
  return typeof raw === "string" && (PERIODS as readonly string[]).includes(raw) ? (raw as Period) : "month";
}
