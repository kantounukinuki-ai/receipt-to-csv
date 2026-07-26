import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { GUIDES } from "@/lib/guides";

// 公開ページのサイトマップ。
// ガイド記事は lib/guides.ts を唯一の情報源として自動列挙する。
// lastModified はビルド時に固定（頻繁に変える必要はない）。
const LAST_MODIFIED = "2026-07-26";

type ChangeFreq = MetadataRoute.Sitemap[number]["changeFrequency"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();

  const routes: Array<{ path: string; changeFrequency: ChangeFreq; priority: number }> = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    // ガイド記事（lib/guides.ts と同期）
    ...GUIDES.map((g) => ({
      path: g.slug,
      changeFrequency: "monthly" as ChangeFreq,
      priority: 0.8,
    })),
    // 情報・法務ページ
    { path: "/about", changeFrequency: "yearly", priority: 0.3 },
    { path: "/contact", changeFrequency: "yearly", priority: 0.3 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ];

  return routes.map((r) => ({
    url: `${base}${r.path === "/" ? "" : r.path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
