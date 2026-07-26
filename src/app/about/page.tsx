import type { Metadata } from "next";
import Link from "next/link";
import { ScanLine } from "lucide-react";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "運営者情報",
  description: `${SITE.name}の運営者情報・お問い合わせ先。`,
  alternates: { canonical: "/about" },
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 border-b py-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
      <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default function AboutPage() {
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

      <article className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">運営者情報</h1>
          <p className="text-sm text-muted-foreground">
            当サイトの運営者および連絡先は以下のとおりです。
          </p>
        </div>

        <dl>
          <Row label="サイト名">{SITE.name}</Row>
          <Row label="運営者">{SITE.operator}</Row>
          <Row label="事業内容">{SITE.business}</Row>
          <Row label="お問い合わせ">
            <a href={`mailto:${SITE.contactEmail}`} className="text-primary underline">
              {SITE.contactEmail}
            </a>
            <p className="mt-1 text-xs text-muted-foreground">
              お問い合わせは原則メールにて承ります。詳しくは
              <Link href="/contact" className="text-primary underline">
                お問い合わせページ
              </Link>
              をご覧ください。
            </p>
          </Row>
          <Row label="プライバシー">
            <Link href="/privacy" className="text-primary underline">
              プライバシーポリシー
            </Link>
          </Row>
        </dl>
      </article>
    </main>
  );
}
