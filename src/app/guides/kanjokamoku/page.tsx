import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ComparisonTable } from "@/components/comparison-table";
import { RelatedGuides } from "@/components/related-guides";
import { SITE, getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "経費の勘定科目 一覧・早わかりガイド（個人事業主向け）",
  description:
    "個人事業主・フリーランス向けに、確定申告でよく使う経費の勘定科目を一覧で解説。旅費交通費・消耗品費・会議費・接待交際費など、領収書をどの科目で仕訳するか具体例つきで早わかり。",
  alternates: { canonical: "/guides/kanjokamoku" },
};

// 勘定科目ごとの解説データ（ツールが推測に使う10科目と対応）
const ACCOUNTS: Array<{ name: string; examples: string; point: string }> = [
  {
    name: "旅費交通費",
    examples: "電車・バス・タクシー代、ガソリン代、駐車場代、出張の宿泊費・航空券",
    point: "業務のための移動にかかった費用。ICカードのチャージではなく実際の利用分を計上する。",
  },
  {
    name: "消耗品費",
    examples: "文房具、プリンタ用紙・インク、10万円未満の備品、梱包資材",
    point: "使用可能期間が1年未満、または取得価額10万円未満のものが目安。高額なものは資産計上の検討を。",
  },
  {
    name: "会議費",
    examples: "打ち合わせ時のカフェ代、会議室レンタル代、来客用のお茶・弁当",
    point: "取引先との商談や社内会議にかかる飲食費。1人あたりの金額が高額な接待は接待交際費と区別する。",
  },
  {
    name: "接待交際費",
    examples: "取引先との会食・接待、お中元・お歳暮、慶弔費、手土産代",
    point: "事業関係者との親睦・接待の費用。私的な飲食と混同しないよう、相手先や目的をメモしておく。",
  },
  {
    name: "通信費",
    examples: "携帯電話・固定電話料金、インターネット回線、切手・はがき、サーバー・ドメイン代",
    point: "自宅兼事務所で私用と共用する場合は、事業使用分だけを家事按分して計上する。",
  },
  {
    name: "新聞図書費",
    examples: "業務関連の書籍・雑誌、新聞、有料メルマガ、業界の電子書籍",
    point: "情報収集・知識習得のための費用。事業と関連する内容であることがポイント。",
  },
  {
    name: "水道光熱費",
    examples: "電気代、ガス代、水道代",
    point: "事務所の光熱費。自宅兼事務所なら使用面積・時間などで家事按分する。",
  },
  {
    name: "広告宣伝費",
    examples: "Web広告の出稿費、チラシ・名刺の印刷、看板、サンプル配布",
    point: "不特定多数へ向けた宣伝・集客の費用。特定の相手への接待は接待交際費になる。",
  },
  {
    name: "福利厚生費",
    examples: "お茶・お菓子などの備品、健康診断、慰安・レクリエーション費用",
    point: "従業員のための費用が基本。従業員のいない個人事業主では計上できる場面が限られる点に注意。",
  },
  {
    name: "雑費",
    examples: "少額でどの科目にも当てはまらない費用、クリーニング代、少額の手数料",
    point: "使いすぎると内訳が不明瞭になる。金額が大きい・頻度が高いものは専用の科目を立てるのが望ましい。",
  },
];

function articleJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "経費の勘定科目 一覧・早わかりガイド（個人事業主向け）",
    description:
      "個人事業主・フリーランス向けに、確定申告でよく使う経費の勘定科目を具体例つきで解説。",
    author: { "@type": "Organization", name: SITE.operator },
    publisher: { "@type": "Organization", name: SITE.name },
    mainEntityOfPage: `${getSiteUrl()}/guides/kanjokamoku`,
  };
}

export default function KanjokamokuGuidePage() {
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
            経費の勘定科目 一覧・早わかりガイド
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            確定申告や記帳で領収書を仕訳するとき、「これはどの勘定科目？」と迷いがちです。このページでは、個人事業主・フリーランスがよく使う勘定科目を、具体的な領収書の例つきで一覧にまとめました。まずは代表的な科目を押さえておけば、日々の記帳がぐっとラクになります。
          </p>
          <p className="text-xs text-muted-foreground">
            ※ 本ページは一般的な情報提供であり、個別の税務判断を保証するものではありません。判断に迷う場合は税理士等の専門家にご相談ください。
          </p>
        </div>

        {/* 勘定科目の一覧テーブル */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold">よく使う勘定科目の一覧</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="p-3 font-semibold">勘定科目</th>
                  <th className="p-3 font-semibold">領収書の例</th>
                  <th className="p-3 font-semibold">仕訳のポイント</th>
                </tr>
              </thead>
              <tbody>
                {ACCOUNTS.map((a) => (
                  <tr key={a.name} className="border-b align-top">
                    <td className="whitespace-nowrap p-3 font-semibold">
                      {a.name}
                    </td>
                    <td className="p-3 text-muted-foreground">{a.examples}</td>
                    <td className="p-3 text-muted-foreground">{a.point}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 選び方のコツ */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">勘定科目を選ぶときのコツ</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>
              <strong className="text-foreground">一度決めた科目は毎回そろえる。</strong>
              同じ種類の支出は同じ科目で計上すると、集計や見直しがしやすくなります。
            </li>
            <li>
              <strong className="text-foreground">「雑費」に頼りすぎない。</strong>
              金額が大きい・頻度が高いものは専用の科目を立てると、経費の内訳が明確になります。
            </li>
            <li>
              <strong className="text-foreground">私用と共用するものは家事按分。</strong>
              通信費・水道光熱費などは、事業で使った割合だけを経費にします。
            </li>
            <li>
              <strong className="text-foreground">目的をメモしておく。</strong>
              特に会議費・接待交際費は、誰との何のための支出かを残しておくと安心です。
            </li>
          </ul>
        </section>

        {/* ツールへの導線 */}
        <section className="rounded-2xl border bg-card p-5 text-center sm:p-6">
          <h2 className="text-lg font-bold">領収書の仕訳、自動でやってみませんか？</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            「領収書らくらくCSV」なら、領収書を撮ってアップロードするだけで、日付・金額・支払先に加えて
            <strong className="text-foreground">勘定科目まで自動で推測</strong>
            。読み取った内容はその場で修正でき、CSVにまとめて出力できます。
          </p>
          <Link
            href="/"
            className={cn(buttonVariants({ size: "lg" }), "mt-4")}
          >
            無料で領収書をCSVにする
            <ArrowRight className="size-4" />
          </Link>
        </section>

        {/* CVR: クラウド会計ソフト比較 */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">仕訳そのものを自動化するなら</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            毎月の勘定科目の判断や記帳を根本からラクにしたいなら、クラウド会計ソフトの導入が近道です。銀行・カードの明細を自動で取り込み、AIが勘定科目を提案してくれます。
          </p>
          <ComparisonTable />
        </section>

        <RelatedGuides currentSlug="/guides/kanjokamoku" />

        <div className="border-t pt-6 text-sm">
          <Link href="/" className="text-primary underline">
            ← トップページ（領収書CSV変換ツール）に戻る
          </Link>
        </div>
      </article>
    </main>
  );
}
