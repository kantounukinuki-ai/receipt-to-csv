import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// 公開ページのサイトマップ。新しいページを追加したらここにも追記する。
// lastModified はビルド時に固定（頻繁に変える必要はない）。
const LAST_MODIFIED = "2026-07-25";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/guides/kanjokamoku", changeFrequency: "monthly", priority: 0.8 },
    { path: "/about", changeFrequency: "yearly", priority: 0.3 },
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
