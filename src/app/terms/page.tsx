import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "利用規約",
  description: `${SITE.name}の利用規約。抽出結果の正確性に関する免責、禁止事項、外部サービスの利用等について定めています。`,
  alternates: { canonical: "/terms" },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <main className="flex-1">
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

      <article className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">利用規約</h1>
          <p className="text-sm text-muted-foreground">
            本規約は、{SITE.name}（以下「当サイト」）が提供する領収書・レシートのデータ化サービス（以下「本サービス」）の利用条件を定めるものです。利用者は、本サービスを利用することで本規約に同意したものとみなします。
          </p>
        </div>

        <Section title="1. サービス内容">
          <p>
            本サービスは、利用者がアップロードした領収書・レシートの画像から、日付・金額・支払先・勘定科目等の情報をAIによって抽出し、CSV形式で出力するツールを提供します。
          </p>
        </Section>

        <Section title="2. 抽出結果の正確性・免責">
          <p>
            本サービスによるデータ化結果は、AIによる自動抽出であり、その
            <strong className="text-foreground">正確性・完全性を保証するものではありません</strong>
            。読み取り誤り・抜け・誤分類が生じる場合があります。
          </p>
          <p>
            確定申告・記帳・税務申告その他の用途に利用する際は、
            <strong className="text-foreground">必ず利用者ご自身で内容を確認・修正</strong>
            してください。抽出結果の利用により生じたいかなる損害についても、当サイトは責任を負いません。
          </p>
          <p>
            本サービスは税務・会計に関する助言を行うものではありません。個別の税務判断については、税理士等の専門家にご相談ください。
          </p>
        </Section>

        <Section title="3. 画像・データの取り扱い">
          <p>
            アップロードされた画像の取り扱いについては、
            <Link href="/privacy" className="text-primary underline">
              プライバシーポリシー
            </Link>
            に定めるとおりです。利用者は、第三者の権利を侵害する画像や、アップロードの権限を有しない画像を送信してはなりません。
          </p>
        </Section>

        <Section title="4. 禁止事項">
          <p>利用者は、本サービスの利用にあたり、以下の行為をしてはなりません。</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>法令または公序良俗に違反する行為</li>
            <li>当サイトのサーバー・システムに過度な負荷をかける行為、自動化された大量アクセス</li>
            <li>本サービスの運営を妨害する行為、不正アクセス行為</li>
            <li>本サービスを複製・改変し、無断で再配布・再販売する行為</li>
            <li>第三者の権利を侵害する画像・データを送信する行為</li>
          </ul>
        </Section>

        <Section title="5. アフィリエイト広告">
          <p>
            当サイトは、第三者が提供するアフィリエイトプログラム（A8.net等）に参加しており、広告主の商品・サービス（クラウド会計ソフト等）を紹介しています。広告リンク経由での申込・契約に関する契約は、利用者と各広告主との間で成立するものであり、当サイトはその内容について責任を負いません。
          </p>
        </Section>

        <Section title="6. サービスの変更・停止">
          <p>
            当サイトは、利用者への事前の通知なく、本サービスの内容を変更し、または提供を中断・終了することができます。これによって利用者に生じた損害について、当サイトは責任を負いません。
          </p>
        </Section>

        <Section title="7. 規約の変更">
          <p>
            当サイトは、必要に応じて本規約を変更することができます。変更後の規約は、当ページに掲載した時点から効力を生じます。
          </p>
        </Section>

        <Section title="8. お問い合わせ">
          <p>
            本規約に関するお問い合わせは、
            <a href={`mailto:${SITE.contactEmail}`} className="text-primary underline">
              {SITE.contactEmail}
            </a>
            までご連絡ください。
          </p>
        </Section>

        <p className="text-xs text-muted-foreground">制定日：{SITE.year}年</p>
      </article>
    </main>
  );
}
