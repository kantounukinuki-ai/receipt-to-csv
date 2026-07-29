import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SiteFooter } from "@/components/site-footer";
import { AuthProvider } from "@/lib/auth-context";
import { SITE, getSiteUrl } from "@/lib/site";
import "./globals.css";

// Google AdSense の発行者ID。ローダー＋確認用メタタグの両方で使用する。
const ADSENSE_CLIENT = "ca-pub-6540000207014864";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const TITLE = "領収書らくらくCSV｜撮るだけで経理データ化・CSV変換（無料）";
const DESCRIPTION =
  "領収書・レシートを撮影してアップロードするだけで、日付・金額・支払先・勘定科目をAIが自動抽出。Excelで文字化けしないBOM付きUTF-8のCSV（freee・マネーフォワード形式にも対応）に変換できます。会員登録不要・無料。";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: TITLE,
    template: `%s｜${SITE.name}`,
  },
  description: DESCRIPTION,
  applicationName: SITE.name,
  keywords: [
    "領収書 CSV",
    "レシート CSV",
    "領収書 データ化",
    "経費 CSV 変換",
    "確定申告 領収書 まとめ方",
    "勘定科目 自動",
    "freee CSV 取込",
    "マネーフォワード CSV",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: TITLE,
    description: DESCRIPTION,
    locale: "ja_JP",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
  // AdSense のサイト確認用メタタグ（初期HTMLの<head>に出力される）
  other: {
    "google-adsense-account": ADSENSE_CLIENT,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <SiteFooter />
        <Analytics />
        {/* Google AdSense ローダー。
            beforeInteractive で初期HTMLの<head>に実タグとして出力される
            （＝AdSenseの「コードスニペット」所有権確認が通る形）。 */}
        <Script
          id="adsbygoogle-init"
          async
          strategy="beforeInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        />
      </body>
    </html>
  );
}
