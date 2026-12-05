"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { StoreProductCard } from "@/lib/catalog/types";

const MIN_LOOP_ITEMS = 7;
const SECONDS_PER_ITEM = 6;

type Props = {
  items: StoreProductCard[];
  label: string;
  renderItem: (product: StoreProductCard) => ReactNode;
};

function fillLoop(items: StoreProductCard[]): StoreProductCard[] {
  const out: StoreProductCard[] = [];
  while (out.length < Math.max(MIN_LOOP_ITEMS, items.length)) out.push(...items);
  return out;
}

export function CategoryMarquee({ items, label, renderItem }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setArmed(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const loop = armed ? fillLoop(items) : items;
  const style = { "--marquee-duration": `${loop.length * SECONDS_PER_ITEM}s` } as CSSProperties;

  const copy = (hidden: boolean) => (
    <ul className="marquee-copy" aria-hidden={hidden || undefined} inert={hidden || undefined}>
      {loop.map((product, i) => {
        const duplicate = hidden || i >= items.length;
        return (
          <li
            key={`${product.id}-${i}`}
            className="w-[260px] shrink-0 sm:w-[280px]"
            aria-hidden={!hidden && duplicate ? true : undefined}
            inert={!hidden && duplicate ? true : undefined}
          >
            {renderItem(product)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div ref={ref} className="marquee" data-running={(armed && inView) || undefined} style={style} role="region" aria-label={label}>
      <div className="marquee-track">
        {copy(false)}
        {armed ? copy(true) : null}
      </div>
    </div>
  );
}
