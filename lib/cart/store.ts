"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MAX_LINES, MAX_QTY_PER_LINE } from "./limits";

/**
 * Client cart persisted in localStorage. Prices here are display snapshots only:
 * the server re-prices every line at cart and checkout time.
 */
export type CartLine = {
  productId: string;
  variantId: string | null;
  qty: number;
  // display snapshot
  slug: string;
  name: string;
  image: string | null;
  unitPrice: number;
  variantLabel: string | null;
};

const KEY = "mp_cart_v1";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedLines: CartLine[] = EMPTY;

function isLine(v: unknown): v is CartLine {
  if (!v || typeof v !== "object") return false;
  const l = v as Record<string, unknown>;
  return typeof l.productId === "string" && typeof l.qty === "number" && typeof l.name === "string";
}

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cachedLines;
  }
  if (raw === cachedRaw) return cachedLines;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedLines = Array.isArray(parsed) ? parsed.filter(isLine).slice(0, MAX_LINES) : EMPTY;
  } catch {
    cachedLines = EMPTY;
  }
  return cachedLines;
}

function write(lines: CartLine[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage full/blocked: keep in memory for this tab.
    cachedRaw = null;
    cachedLines = lines;
  }
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const sameLine = (a: Pick<CartLine, "productId" | "variantId">, b: Pick<CartLine, "productId" | "variantId">) =>
  a.productId === b.productId && (a.variantId ?? null) === (b.variantId ?? null);

const clampQty = (q: number) => Math.min(Math.max(Math.trunc(q), 1), MAX_QTY_PER_LINE);

export function useCart() {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);

  const add = useCallback((line: CartLine) => {
    const current = read();
    const existing = current.find((l) => sameLine(l, line));
    write(
      existing
        ? current.map((l) => (sameLine(l, line) ? { ...line, qty: clampQty(l.qty + line.qty) } : l))
        : [...current, { ...line, qty: clampQty(line.qty) }].slice(-MAX_LINES),
    );
  }, []);

  const setQty = useCallback((productId: string, variantId: string | null, qty: number) => {
    write(read().map((l) => (sameLine(l, { productId, variantId }) ? { ...l, qty: clampQty(qty) } : l)));
  }, []);

  const remove = useCallback((productId: string, variantId: string | null) => {
    write(read().filter((l) => !sameLine(l, { productId, variantId })));
  }, []);

  const clear = useCallback(() => write([]), []);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  return { lines, count, add, setQty, remove, clear };
}
