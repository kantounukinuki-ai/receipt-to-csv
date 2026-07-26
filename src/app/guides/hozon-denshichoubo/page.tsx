import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { RelatedGuides } from "@/components/related-guides";
import { SITE, getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const SLUG = "/guides/hozon-denshichoubo";

export const metadata: Metadata = {
  title: "レシート・領収書の保存ルール（電子帳簿保存法の要点）",
  description:
    "レシートや領収書はいつまで・どう保存する？ 電子帳簿保存法の3区分（電子帳簿等保存・スキャナ保存・電子取引データ保存）や、紙とデータの保存の考え方の要点を、個人事業主向けにわかりやすく整理します。",
  alternates: { canonical: SLUG },
};

function articleJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "レシート・領収書の保存ルール（電子帳簿保存法の要点）",
    description:
      "電子帳簿保存法の3区分や、電子取引データ・紙の領収書の保存の考え方の要点を整理。",
    author: { "@type": "Organization", name: SITE.operator },
    publisher: { "@type": "Organization", name: SITE.name },
    mainEntityOfPage: `${getSiteUrl()}${SLUG}`,
  };
}

export default function HozonGuidePage() {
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
            レシート・領収書の保存ルール（電子帳簿保存法の要点）
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            「領収書はいつまで取っておくの？」「スマホで撮った画像だけで捨てていい？」——保存のルールは、紙かデータか、どう受け取ったかによって考え方が変わります。このページでは、個人事業主が押さえておきたい保存の要点を、電子帳簿保存法の考え方を軸に整理します。
          </p>
          <div className="rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            ※ 本ページは一般的な情報提供であり、正確性・網羅性を保証するものではありません。電子帳簿保存法などの制度は改正されることがあります。実際の対応にあたっては、必ず
            <a
              href="https://www.nta.go.jp/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              国税庁の公表情報
            </a>
            や税理士等の専門家にご確認ください。
          </div>
        </div>

        {/* 3区分 */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold">電子帳簿保存法の「3つの区分」</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            電子帳簿保存法は、帳簿・書類を電子データで保存する際のルールを定めた法律で、一般に次の3つの区分で語られます。
          </p>
          <div className="space-y-3">
            <div className="rounded-2xl border bg-card p-5">
              <h3 className="font-bold">① 電子帳簿等保存</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                会計ソフトなどで最初から電子的に作成した帳簿・書類を、そのまま電子データで保存する方法です。任意で選べる保存方法とされています。
              </p>
            </div>
            <div className="rounded-2xl border bg-card p-5">
              <h3 className="font-bold">② スキャナ保存</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                紙で受け取った領収書・請求書などを、スキャンや撮影で画像化して保存する方法です。こちらも任意ですが、保存にあたって満たすべき要件（解像度やタイムスタンプ等）が定められているとされています。
              </p>
            </div>
            <div className="rounded-2xl border bg-card p-5">
              <h3 className="font-bold">③ 電子取引データ保存</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                メールやWebサイト、ネット通販などで<strong className="text-foreground">電子的に受け取った</strong>領収書・請求書のデータについての区分です。これらは原則としてデータのまま保存することが求められるとされており、①②と違い任意ではない点に注意が必要です。
              </p>
            </div>
          </div>
        </section>

        {/* 紙とデータ */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">紙で受け取った領収書はどうする？</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            店頭でもらう紙のレシート・領収書は、紙のまま保存するのが基本です。一定の要件を満たせば、スキャナ保存（②）によって画像で保存し、紙の廃棄を選べる場合もあるとされています。要件は細かく、運用の準備も必要になるため、導入時は最新の要件を確認しましょう。
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            一方、ネット通販の購入明細やメール添付のPDF領収書などは「電子取引データ（③）」に該当し、印刷して紙で保管するだけでなく、データのまま残しておく対応が求められるのが一般的です。
          </p>
        </section>

        {/* 保存期間 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">保存期間の目安</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            領収書などの保存期間は、一般に確定申告の種類（青色・白色）や書類の性質によって異なり、数年〜10年程度とされる場合があります。具体的な年数は状況によって変わるため、
            <Link href="/guides/kakutei-ryoshusho" className="text-primary underline">
              確定申告の準備
            </Link>
            とあわせて、国税庁の情報や税理士にご確認ください。
          </p>
        </section>

        {/* ツールの位置づけ */}
        <section className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-5 sm:p-6">
          <h2 className="text-lg font-bold">このツールの位置づけ</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            「領収書らくらくCSV」は、領収書の内容を読み取って
            <strong className="text-foreground">整理・入力（記帳の前工程）を効率化</strong>
            するためのツールです。CSVにまとめることで集計や会計ソフトへの取り込みがラクになります。ただし、これは法令上の保存要件（スキャナ保存や電子取引データ保存の要件）を満たすことを保証するものではありません。<strong className="text-foreground">原本や電子データの保存は、制度の要件に沿って別途行ってください。</strong>
          </p>
          <Link href="/" className={cn(buttonVariants({ size: "lg" }), "mt-4")}>
            領収書をCSVにまとめてみる
            <ArrowRight className="size-4" />
          </Link>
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
