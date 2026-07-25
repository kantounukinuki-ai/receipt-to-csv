import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// クローラー向け robots.txt を生成。全ページの巡回を許可し、
// APIエンドポイントのみ除外。sitemap の場所を明示する。
export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/api/",
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
