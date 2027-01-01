import Image from "next/image";
import { cn } from "@/lib/utils";
import { STORE_BRAND_NAME } from "@/lib/site";

/** The Magic Herbal store logo (store only; the partners platform keeps its own mark). */
export function StoreLogo({ className, priority = false, sizes = "160px" }: { className?: string; priority?: boolean; sizes?: string }) {
  return (
    <Image
      src="/brand/magic-herbal-logo.webp"
      alt={`شعار ${STORE_BRAND_NAME} — منتجات طبيعية لصحتك وجمالك`}
      title={STORE_BRAND_NAME}
      width={560}
      height={246}
      priority={priority}
      sizes={sizes}
      className={cn("h-auto w-auto object-contain", className)}
    />
  );
}
