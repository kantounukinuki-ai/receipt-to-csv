import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: `${SITE.name}のプライバシーポリシー（個人情報・画像・Cookie・外部送信の取り扱い）。`,
  alternates: { canonical: "/privacy" },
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

export default function PrivacyPage() {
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
          <h1 className="text-2xl font-bold">プライバシーポリシー</h1>
          <p className="text-sm text-muted-foreground">
            {SITE.name}（以下「当サイト」）は、利用者の個人情報・データを以下の方針に基づき取り扱います。
          </p>
        </div>

        <Section title="1. 取得する情報と取り扱い">
          <p>
            <strong className="text-foreground">アップロードされた画像：</strong>
            領収書・レシートの画像は、記載内容をデータ化する目的のみに使用します。当サイトのサーバーに永続的に保存することはなく、データ化の処理のために外部のAI解析サービス（Anthropic）へ送信し、処理後はテーブル表示用のテキストデータのみを利用者の画面に返します。ログインの有無にかかわらず、領収書画像を保存することはありません。
          </p>
          <p>
            <strong className="text-foreground">アカウント情報・抽出データ（ログイン利用時）：</strong>
            ログインしてご利用の場合、認証のためのアカウント情報（メールアドレス等）と、
            <strong className="text-foreground">抽出後の構造化データ（日付・金額・支払先・勘定科目・登録番号・税率・消費税額など）</strong>
            を、Google の Firebase（Authentication / Cloud Firestore）に保存します。これは明細の保存・パソコンやアプリ間での同期のために利用します。
            <strong className="text-foreground">領収書画像そのものは保存しません。</strong>
            ログインせずにご利用の場合は、抽出結果はご利用中の画面内でのみ扱い、当サイトのアカウントには保存しません（保存しないモード）。保存したデータは、明細一覧の画面からご自身で削除できます。
          </p>
          <p>
            <strong className="text-foreground">決済情報：</strong>
            有料プランのお支払いは決済代行サービス（Stripe）を通じて処理します。クレジットカード番号等の決済情報は Stripe が取り扱い、当サイトのサーバーが保持することはありません。
          </p>
          <p>
            <strong className="text-foreground">アクセス解析情報：</strong>
            サイト改善のため、ページの閲覧状況を統計的に計測します（Vercel Analytics）。個人を特定する情報は取得しません。
          </p>
          <p>
            <strong className="text-foreground">Cookie等：</strong>
            当サイトはアフィリエイトプログラム（A8.net）を利用しており、広告リンクの成果計測のために、リンク先事業者やASPによってCookieが利用される場合があります。
          </p>
        </Section>

        <Section title="2. 利用目的">
          <ul className="list-disc space-y-1 pl-5">
            <li>領収書・レシートのデータ化サービスの提供のため</li>
            <li>サービスの品質向上・不具合改善のため</li>
            <li>アフィリエイト広告の成果計測のため</li>
          </ul>
        </Section>

        <Section title="3. 外部サービスへの送信・第三者提供">
          <p>サービス提供のため、以下の外部サービスを利用します。</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Anthropic（アップロード画像のAI解析・データ化）</li>
            <li>Google Firebase（ログイン認証・抽出データの保存。※ログイン利用時）</li>
            <li>Stripe（有料プランの決済処理。※有料プランご利用時）</li>
            <li>Vercel（ホスティングおよびアクセス解析）</li>
            <li>A8.net（アフィリエイト広告の配信・成果計測）</li>
          </ul>
          <p>
            法令に基づく場合を除き、取得した情報を上記目的の範囲を超えて第三者に提供することはありません。
          </p>
        </Section>

        <Section title="4. アフィリエイト広告について">
          <p>
            当サイトは第三者が提供するアフィリエイトプログラム（A8.net等）に参加しており、広告主の商品・サービスを紹介し、その成果に応じて報酬を得ることがあります。広告である旨はページ内に表示しています。
          </p>
        </Section>

        <Section title="5. 免責事項">
          <p>
            当サイトのデータ化結果はAIによる自動抽出であり、正確性を保証するものではありません。確定申告・記帳等への利用にあたっては、必ず利用者ご自身で内容をご確認ください。当サイトの利用により生じた損害について、当サイトは責任を負いかねます。
          </p>
        </Section>

        <Section title="6. お問い合わせ">
          <p>
            本ポリシーに関するお問い合わせは、
            <a href={`mailto:${SITE.contactEmail}`} className="text-primary underline">
              {SITE.contactEmail}
            </a>
            、または
            <Link href="/contact" className="text-primary underline">
              お問い合わせページ
            </Link>
            よりご連絡ください。
          </p>
        </Section>

        <Section title="7. 改定">
          <p>
            本ポリシーは、必要に応じて予告なく改定することがあります。改定後の内容は当ページに掲載した時点で効力を生じます。
          </p>
        </Section>
      </article>
    </main>
  );
}
