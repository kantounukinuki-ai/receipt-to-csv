import Link from "next/link";
import { SITE } from "@/lib/site";

// 全ページ共通のフッター。PR表記＋法務ページへの導線（A8審査でも有利）。
export function SiteFooter() {
  return (
    <footer className="mt-10 border-t py-6">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 sm:px-6">
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            ホーム
          </Link>
          <Link href="/guides/kanjokamoku" className="hover:text-foreground">
            勘定科目ガイド
          </Link>
          <Link href="/about" className="hover:text-foreground">
            運営者情報
          </Link>
          <Link href="/contact" className="hover:text-foreground">
            お問い合わせ
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            プライバシーポリシー
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            利用規約
          </Link>
        </nav>
        <p className="text-center text-xs text-muted-foreground">
          ※ 本ページにはアフィリエイト広告（PR）を含みます。
        </p>
        <p className="text-center text-xs text-muted-foreground">
          © {SITE.year} {SITE.name}
        </p>
      </div>
    </footer>
  );
}
