// ============================================================
// お役立ちガイド記事の一覧（一元管理）。
// ------------------------------------------------------------
// この配列を唯一の情報源として、sitemap・トップの導線・
// 各記事間の相互リンクを生成する（追加時はここに1件足すだけ）。
// slug は "/guides/xxx" 形式（先頭スラッシュあり）。
// ============================================================
export type GuideMeta = {
  slug: string;
  /** ナビ・カード用の短いタイトル */
  title: string;
  /** カード・meta description 用の要約 */
  description: string;
};

export const GUIDES: GuideMeta[] = [
  {
    slug: "/guides/kanjokamoku",
    title: "経費の勘定科目 一覧・早わかりガイド",
    description:
      "個人事業主・フリーランスがよく使う経費の勘定科目を、具体的な領収書の例つきで一覧解説。仕訳の迷いを減らします。",
  },
  {
    slug: "/guides/kakutei-ryoshusho",
    title: "確定申告で領収書をまとめる方法",
    description:
      "集める→分類→データ化→集計→保存の5ステップで、確定申告に向けた領収書整理の進め方を具体的に解説します。",
  },
  {
    slug: "/guides/hozon-denshichoubo",
    title: "レシート・領収書の保存ルール（電子帳簿保存法の要点）",
    description:
      "電子帳簿保存法の3区分や、電子取引データ・紙の領収書の保存の考え方の要点を、実務目線でわかりやすく整理します。",
  },
];

/** 指定slug以外のガイド（関連リンク用） */
export function otherGuides(currentSlug: string): GuideMeta[] {
  return GUIDES.filter((g) => g.slug !== currentSlug);
}
