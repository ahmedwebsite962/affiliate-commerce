import type { MetadataRoute } from "next";
import { STORE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/order/", "/search", "/partners", "/api/"] }],
    sitemap: `${STORE_URL}/sitemap.xml`,
    host: STORE_URL,
  };
}
