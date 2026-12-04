"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Main image + thumbnails. (Phase 6 upgrades this to the 3D stage.) */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-gold/25 bg-surface shadow-card">
        {current ? (
          <Image
            src={current}
            alt={`${name} — صورة ${active + 1}`}
            title={name}
            fill
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        ) : null}
      </div>
      {images.length > 1 ? (
        <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6" aria-label="صور المنتج">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`عرض الصورة ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-xl border bg-surface transition-colors",
                  i === active ? "border-gold" : "border-white/10 hover:border-azure/60",
                )}
              >
                <Image src={src} alt={`${name} — صورة مصغرة ${i + 1}`} title={name} fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
