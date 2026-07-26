import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { RelatedGuides } from "@/components/related-guides";
import { SITE, getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const SLUG = "/guides/kakutei-ryoshusho";

export const metadata: Metadata = {
  title: "確定申告で領収書をまとめる方法【5ステップ】",
  description:
    "確定申告に向けた領収書の整理を、集める→分類→データ化→集計→保存の5ステップで解説。レシートの扱いや勘定科目の分け方、CSVでまとめて会計ソフトへ取り込む流れまで、個人事業主向けに具体的に紹介します。",
  alternates: { canonical: SLUG },
};

const STEPS: Array<{ title: string; body: string; tips?: string[] }> = [
  {
    title: "① 領収書・レシートを集める",
    body: "まずは対象期間（確定申告なら基本的にその年の1月1日〜12月31日）の領収書・レシートを一か所に集めます。現金・クレジットカード・電子マネー・口座振替など、支払い方法ごとに漏れがないか見直しましょう。",
    tips: [
      "レシートでも、日付・金額・宛先（店名）・内容がわかれば支払いの記録として使えるのが一般的です。",
      "クレジットカードやネット購入の明細は、印刷またはPDFで残しておくと突き合わせがラクになります。",
    ],
  },
  {
    title: "② 月別・勘定科目別に分類する",
    body: "集めた領収書を、月ごと、さらに勘定科目（旅費交通費・消耗品費・通信費など）ごとに分けます。あとで集計・入力するときの手間が大きく変わります。",
    tips: [
      "科目の判断に迷ったら、勘定科目ガイドを参照してルールを固定すると、毎回ブレずに済みます。",
      "私用と共用するもの（通信費・水道光熱費など）は、事業で使った割合だけを経費にする「家事按分」を検討します。",
    ],
  },
  {
    title: "③ 日付・金額・支払先・科目をデータ化する",
    body: "分類したら、1枚ずつ「日付・金額・支払先・勘定科目」を表（CSV）に起こします。ここが最も手間のかかる工程ですが、あとの集計や会計ソフトへの取り込みが一気にラクになります。",
    tips: [
      "手入力は時間がかかるうえ、金額の転記ミスも起きがちです。撮影して自動でデータ化する方法（下記）を使うと、この工程を短縮できます。",
    ],
  },
  {
    title: "④ 集計して申告書・会計ソフトに反映する",
    body: "科目ごとに合計金額を集計し、確定申告書（収支内訳書・青色申告決算書など）や会計ソフトに反映します。CSVにまとめてあれば、会計ソフトのインポート機能で取り込める場合が多く、転記の手間を減らせます。",
  },
  {
    title: "⑤ 原本を保存する",
    body: "入力が終わっても、領収書の原本（または要件を満たす電子データ）は一定期間の保存が必要とされています。保存のルールは制度によって異なるため、別ガイドで要点を整理しています。",
  },
];

function articleJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "確定申告で領収書をまとめる方法【5ステップ】",
    description:
      "確定申告に向けた領収書整理を、集める→分類→データ化→集計→保存の5ステップで解説。",
    author: { "@type": "Organization", name: SITE.operator },
    publisher: { "@type": "Organization", name: SITE.name },
    mainEntityOfPage: `${getSiteUrl()}${SLUG}`,
  };
}

export default function KakuteiRyoshushoGuidePage() {
  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd()) }}
      />

      <header className="border-b bg-card/50">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ScanLine className="size-4" />
            </span>
            <span className="font-bold">{SITE.name}</span>
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold sm:text-3xl">
            確定申告で領収書をまとめる方法【5ステップ】
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            確定申告の時期になって、溜まった領収書の山を前に手が止まっていませんか。領収書の整理は、手順を決めてしまえば毎年ラクになります。このページでは、個人事業主・フリーランスに向けて、領収書をまとめる基本の流れを5つのステップで解説します。
          </p>
          <p className="text-xs text-muted-foreground">
            ※ 本ページは一般的な情報提供です。制度の詳細や個別の判断は、国税庁の公表情報や税理士等の専門家の情報をご確認ください。
          </p>
        </div>

        {/* 5ステップ */}
        <section className="space-y-5">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-2xl border bg-card p-5">
              <h2 className="text-lg font-bold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {s.body}
              </p>
              {s.tips && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {s.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>

        {/* ツール導線 */}
        <section className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-5 text-center sm:p-6">
          <h2 className="text-lg font-bold">
            ③のデータ化を、撮るだけで終わらせる
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            もっとも手間のかかる「1枚ずつのデータ化」は、
            <strong className="text-foreground">領収書らくらくCSV</strong>
            が自動化します。撮影・アップロードすると、日付・金額・支払先・勘定科目に加え、インボイス登録番号・消費税額・税率もAIが読み取り、Excelや会計ソフトで使えるCSVに変換できます。
          </p>
          <Link href="/" className={cn(buttonVariants({ size: "lg" }), "mt-4")}>
            無料で領収書をCSVにする
            <ArrowRight className="size-4" />
          </Link>
        </section>

        {/* よくある疑問 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">よくある疑問</h2>
          <div className="divide-y rounded-xl border bg-card">
            <div className="p-4">
              <p className="font-semibold">レシートでも大丈夫？</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                一般に、日付・金額・店名・内容がわかるレシートは支払いの記録として扱えるとされています。感熱紙は退色しやすいため、早めにデータ化しておくと安心です。
              </p>
            </div>
            <div className="p-4">
              <p className="font-semibold">宛名が「上様」や空欄でも良い？</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                扱いはケースバイケースです。判断に迷う場合は、国税庁の情報や税理士にご確認ください。
              </p>
            </div>
            <div className="p-4">
              <p className="font-semibold">少額の支払いも1件ずつ記録する？</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                少額でも事業の経費であれば記録が基本です。件数が多いときこそ、撮影して自動でデータ化する方法が効果を発揮します。
              </p>
            </div>
          </div>
        </section>

        <RelatedGuides currentSlug={SLUG} />

        <div className="border-t pt-6 text-sm">
          <Link href="/" className="text-primary underline">
            ← トップページ（領収書CSV変換ツール）に戻る
          </Link>
        </div>
      </article>
    </main>
  );
}
