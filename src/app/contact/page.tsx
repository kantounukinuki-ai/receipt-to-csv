import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine, Mail } from "lucide-react";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "お問い合わせ",
  description: `${SITE.name}へのお問い合わせ先。ツールの不具合・ご要望・掲載に関するご連絡はメールにて承ります。`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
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
          <h1 className="text-2xl font-bold">お問い合わせ</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {SITE.name}に関するお問い合わせは、以下のメールアドレスにて承っております。ツールの不具合のご報告、機能のご要望、広告・掲載に関するご連絡など、お気軽にご連絡ください。
          </p>
        </div>

        {/* 問い合わせ手段（メール） */}
        <section className="rounded-2xl border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Mail className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">お問い合わせ先メールアドレス</p>
              <a
                href={`mailto:${SITE.contactEmail}`}
                className="break-all text-lg font-semibold text-primary underline"
              >
                {SITE.contactEmail}
              </a>
            </div>
          </div>
        </section>

        {/* 記載のお願い（返信をスムーズにするため） */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold">お問い合わせ時のお願い</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            お問い合わせの内容によっては、確認・回答にお時間をいただく場合があります。ツールの不具合については、可能な範囲で次の情報を添えていただけると、状況を把握しやすくなります。
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>お使いの端末・ブラウザ（例：iPhone / Safari、Windows / Chrome）</li>
            <li>発生した操作の手順と、表示されたメッセージ</li>
          </ul>
          <p className="text-sm leading-relaxed text-muted-foreground">
            ※ 領収書の画像など、機微な情報はお問い合わせに含めないようご注意ください。画像の取り扱いについては
            <Link href="/privacy" className="text-primary underline">
              プライバシーポリシー
            </Link>
            をご確認ください。
          </p>
        </section>

        {/* 他の情報ページへの導線 */}
        <section className="space-y-2 border-t pt-6 text-sm">
          <p className="text-muted-foreground">関連ページ：</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/about" className="text-primary underline">
              運営者情報
            </Link>
            <Link href="/privacy" className="text-primary underline">
              プライバシーポリシー
            </Link>
            <Link href="/terms" className="text-primary underline">
              利用規約
            </Link>
            <Link href="/" className="text-primary underline">
              トップ（領収書CSV変換ツール）
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
