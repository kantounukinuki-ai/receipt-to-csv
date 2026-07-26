import Link from "next/link";
import {
  Camera,
  Sparkles,
  FileSpreadsheet,
  ShieldCheck,
  Wallet,
  Building2,
  Store,
  ArrowRight,
} from "lucide-react";
import { GUIDES } from "@/lib/guides";

// ============================================================
// トップページの本文コンテンツ（SEO用）。
// ------------------------------------------------------------
// ツールUIだけだと初期HTMLの本文が薄く検索評価が上がりにくいため、
// サービス説明・使い方・ユースケース・FAQ を初期HTMLに含める。
// プレーンな表示専用コンポーネント（クライアント副作用なし）なので、
// クライアントページから呼んでもSSRで初期HTMLに描画される。
// ============================================================

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: "領収書やレシートをCSVに変換するのは無料ですか？",
    a: "はい。会員登録不要で、領収書・レシートの画像をアップロードしてCSVに変換する機能は無料でご利用いただけます。",
  },
  {
    q: "変換したCSVはExcelで文字化けしませんか？",
    a: "BOM付きUTF-8・改行コードCRLFで出力しているため、Excelでそのまま開いても日本語が文字化けしません。ダブルクリックで開けます。",
  },
  {
    q: "freeeやマネーフォワードにそのまま取り込めますか？",
    a: "freee・マネーフォワードの取り込みに使いやすい列構成のCSVを選んで出力できます。会計ソフト側の設定によっては列名の微調整が必要な場合があります。まずは少数の明細でお試しください。",
  },
  {
    q: "何が読み取れますか？",
    a: "日付・金額（税込総額）・支払先・推測される勘定科目に加え、インボイス制度に対応した登録番号（T＋13桁）・消費税額・税率区分（10%／軽減8%）も自動で抽出します。読み取りに自信がない項目はハイライトされるので、目視で確認・修正できます。",
  },
  {
    q: "複数枚をまとめて処理できますか？",
    a: "はい。複数の画像を一度に選択すると、1枚ずつ順番に読み取り、結果を1つの表にまとめます。スマホで撮影してその場でCSV化することもできます。",
  },
  {
    q: "アップロードした画像は保存されますか？",
    a: "領収書画像はデータ化のためだけに使用し、当サイトのサーバーに永続的に保存しません。詳しくはプライバシーポリシーをご確認ください。",
  },
];

const HOWTO = [
  {
    icon: <Camera className="size-5" />,
    title: "① 領収書を撮影・アップロード",
    desc: "スマホで撮影するか、パソコンから画像をドラッグ＆ドロップ。複数枚の一括アップロードにも対応しています。",
  },
  {
    icon: <Sparkles className="size-5" />,
    title: "② AIが項目を自動抽出",
    desc: "日付・金額・支払先・勘定科目をAIが数秒で読み取り。自信がない項目は色付きで表示され、その場で手直しできます。",
  },
  {
    icon: <FileSpreadsheet className="size-5" />,
    title: "③ CSVをダウンロード",
    desc: "汎用形式のほか、freee・マネーフォワード向けの列構成も選べます。Excelで文字化けしないCSVをそのまま出力。",
  },
];

const FEATURES = [
  {
    icon: <Sparkles className="size-5" />,
    title: "AIが勘定科目まで自動で推測",
    desc: "旅費交通費・消耗品費・会議費など、内容から妥当な勘定科目を推測。手入力の手間を大きく減らします。",
  },
  {
    icon: <FileSpreadsheet className="size-5" />,
    title: "会計ソフトに合わせたCSV",
    desc: "汎用・freee・マネーフォワードの列構成を用意。確定申告や記帳の前工程をまるごと短縮できます。",
  },
  {
    icon: <ShieldCheck className="size-5" />,
    title: "画像はサーバーに保存しない",
    desc: "アップロード画像はデータ化のためだけに使用し、永続保存しません。機微な財務データも安心して扱えます。",
  },
];

const USECASES = [
  {
    icon: <Wallet className="size-5" />,
    title: "個人事業主・フリーランス",
    desc: "溜まった領収書の入力を一気に片付けて、確定申告の準備をラクに。",
  },
  {
    icon: <Store className="size-5" />,
    title: "副業・小規模事業",
    desc: "経費のレシートを撮るだけでデータ化。本業のすきま時間で経理を終わらせる。",
  },
  {
    icon: <Building2 className="size-5" />,
    title: "経理・バックオフィス",
    desc: "紙の領収書のデータ入力を効率化し、会計ソフトへの取り込み前工程を短縮。",
  },
];

// FAQ の構造化データ（Google のリッチリザルト対象）
function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

// HowTo の構造化データ
function howToJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "領収書・レシートをCSVに変換する手順",
    step: HOWTO.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.title.replace(/^[①②③]\s*/, ""),
      text: s.desc,
    })),
  };
}

function Card({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

export function HomeContent() {
  return (
    <section className="mx-auto mt-16 max-w-3xl space-y-16">
      {/* 構造化データ */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd()) }}
      />

      {/* サービス概要（本文） */}
      <div className="space-y-3 text-center">
        <h2 className="text-xl font-bold sm:text-2xl">
          領収書・レシートを、撮るだけでCSVに
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          「領収書らくらくCSV」は、領収書やレシートの画像をアップロードするだけで、日付・金額・支払先・勘定科目をAIが自動で読み取り、Excelや会計ソフトで使えるCSVに変換する無料ツールです。
          手作業での転記や電卓での集計をなくし、確定申告や毎月の記帳の手間を大きく減らします。
          変換したCSVはBOM付きUTF-8で出力するため、Excelで開いても文字化けしません。
        </p>
      </div>

      {/* 特長 */}
      <div className="space-y-6">
        <h2 className="text-center text-lg font-bold">このツールの特長</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} {...f} />
          ))}
        </div>
      </div>

      {/* 使い方 */}
      <div className="space-y-6">
        <h2 className="text-center text-lg font-bold">使い方は3ステップ</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {HOWTO.map((s) => (
            <Card key={s.title} icon={s.icon} title={s.title} desc={s.desc} />
          ))}
        </div>
      </div>

      {/* ユースケース */}
      <div className="space-y-6">
        <h2 className="text-center text-lg font-bold">こんな方におすすめ</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {USECASES.map((u) => (
            <Card key={u.title} {...u} />
          ))}
        </div>
      </div>

      {/* お役立ちガイド（内部リンク） */}
      <div className="space-y-6">
        <h2 className="text-center text-lg font-bold">お役立ちガイド</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {GUIDES.map((g) => (
            <Link
              key={g.slug}
              href={g.slug}
              className="flex flex-col rounded-xl border bg-card p-5 hover:border-primary/50"
            >
              <span className="font-semibold">{g.title}</span>
              <span className="mt-1 flex-1 text-sm text-muted-foreground">
                {g.description}
              </span>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                読む
                <ArrowRight className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* FAQ */}
      <div className="space-y-4">
        <h2 className="text-center text-lg font-bold">よくある質問</h2>
        <div className="divide-y rounded-xl border bg-card">
          {FAQ.map((f) => (
            <div key={f.q} className="p-4">
              <p className="font-semibold">{f.q}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
