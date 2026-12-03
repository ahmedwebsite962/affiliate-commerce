import "server-only";
import type { ZodType } from "zod";
import { PlatformError } from "../platform";

/**
 * Typed fetch wrapper for the EasyOrders public API.
 * - `Api-Key` header (key never logged or exposed)
 * - per-request timeout
 * - respects the documented 40 req/min limit using X-Ratelimit-* headers
 * - retries GETs on 429 / 5xx / network errors with exponential backoff + jitter
 * - non-idempotent requests (POST) are retried ONLY on 429 (request rejected, not processed),
 *   never on timeouts or 5xx, to avoid duplicate orders.
 */

export type EasyOrdersConfig = {
  apiKey: string;
  baseUrl: string;
  timeoutMs?: number;
  maxRetries?: number;
  /** Max time to wait for a rate-limit window before failing (ms). */
  maxRateLimitWaitMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
};

type Query = Record<string, string | number | boolean | readonly string[] | undefined>;

export type RequestOptions<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
  schema: ZodType<T>;
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Shared across client instances in one server process. */
const rateState = { remaining: Number.POSITIVE_INFINITY, resetAtMs: 0 };

export class EasyOrdersHttpClient {
  private readonly cfg: Required<Omit<EasyOrdersConfig, "fetchImpl" | "sleep" | "now">>;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;

  constructor(config: EasyOrdersConfig) {
    if (!config.apiKey) throw new Error("EasyOrders API key is missing");
    this.cfg = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl.replace(/\/+$/, ""),
      timeoutMs: config.timeoutMs ?? 15_000,
      maxRetries: config.maxRetries ?? 4,
      maxRateLimitWaitMs: config.maxRateLimitWaitMs ?? 65_000,
    };
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.sleep = config.sleep ?? defaultSleep;
    this.now = config.now ?? Date.now;
  }

  async request<T>(path: string, opts: RequestOptions<T>): Promise<T> {
    const method = opts.method ?? "GET";
    const idempotent = method === "GET";
    const url = this.buildUrl(path, opts.query);

    for (let attempt = 0; ; attempt++) {
      await this.waitForRateLimit();

      let res: Response;
      try {
        res = await this.fetchImpl(url, {
          method,
          headers: {
            "Api-Key": this.cfg.apiKey,
            Accept: "application/json",
            ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
          },
          body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
          signal: AbortSignal.timeout(this.cfg.timeoutMs),
          cache: "no-store",
        });
      } catch (e) {
        const timedOut = e instanceof DOMException && e.name === "TimeoutError";
        if (idempotent && attempt < this.cfg.maxRetries) {
          await this.sleep(this.backoffMs(attempt));
          continue;
        }
        throw new PlatformError(
          timedOut ? `EasyOrders ${method} ${path} timed out` : `EasyOrders ${method} ${path} network error`,
          null,
          idempotent,
        );
      }

      this.recordRateHeaders(res);

      if (res.status === 429) {
        if (attempt < this.cfg.maxRetries) {
          await this.sleep(this.rateLimitWaitMs());
          continue;
        }
        throw new PlatformError("EasyOrders rate limit exceeded", 429, true);
      }

      if (res.status >= 500 && idempotent && attempt < this.cfg.maxRetries) {
        await this.sleep(this.backoffMs(attempt));
        continue;
      }

      const text = await res.text();
      let json: unknown = null;
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          json = text;
        }
      }

      if (!res.ok) {
        throw new PlatformError(
          `EasyOrders ${method} ${path} failed with ${res.status}`,
          res.status,
          res.status >= 500,
          json,
        );
      }

      const parsed = opts.schema.safeParse(json);
      if (!parsed.success) {
        throw new PlatformError(
          `EasyOrders ${method} ${path}: unexpected response shape`,
          res.status,
          false,
          parsed.error.issues.slice(0, 5),
        );
      }
      return parsed.data;
    }
  }

  private buildUrl(path: string, query?: Query): string {
    const url = new URL(`${this.cfg.baseUrl}/${path.replace(/^\/+/, "")}`);
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v === undefined) continue;
      if (Array.isArray(v)) url.searchParams.set(k, v.join(","));
      else url.searchParams.set(k, String(v));
    }
    return url.toString();
  }

  private recordRateHeaders(res: Response): void {
    const remaining = Number(res.headers.get("x-ratelimit-remaining"));
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    if (Number.isFinite(remaining) && res.headers.has("x-ratelimit-remaining")) rateState.remaining = remaining;
    if (Number.isFinite(reset) && reset > 0) {
      // Header is a unix timestamp in seconds.
      rateState.resetAtMs = reset < 1e12 ? reset * 1000 : reset;
    }
  }

  private async waitForRateLimit(): Promise<void> {
    if (rateState.remaining > 1) return;
    const wait = this.rateLimitWaitMs();
    if (wait > 0) await this.sleep(wait);
    rateState.remaining = Number.POSITIVE_INFINITY;
  }

  private rateLimitWaitMs(): number {
    const untilReset = rateState.resetAtMs - this.now();
    const wait = untilReset > 0 ? untilReset + 250 : 5_000;
    return Math.min(wait, this.cfg.maxRateLimitWaitMs);
  }

  private backoffMs(attempt: number): number {
    const base = 500 * 2 ** attempt;
    return Math.min(base + Math.floor(Math.random() * 250), 10_000);
  }
}
