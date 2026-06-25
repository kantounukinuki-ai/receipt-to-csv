import { Check, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PRIMARY_AFFILIATE, SECONDARY_AFFILIATE } from "@/lib/affiliate";
import { cn } from "@/lib/utils";

// セルの値：true=◯（アイコン）／文字列=補足テキスト
type Cell = true | string;
type Feature = { label: string; freee: Cell; mf: Cell };

// 一般的に両社が備える機能を中立的に併記（CVR目的の比較コンテンツ）。
const FEATURES: Feature[] = [
  { label: "スマホ撮影でかんたん入力", freee: true, mf: true },
  { label: "銀行・クレジットカードの明細を自動取込", freee: true, mf: true },
  { label: "AIによる勘定科目の自動仕訳", freee: true, mf: true },
  { label: "確定申告書類の作成", freee: "質問に答えるだけ", mf: "ステップ形式で作成" },
  { label: "CSVデータの取込に対応", freee: true, mf: true },
  { label: "無料で試せる", freee: true, mf: true },
  { label: "こんな人に向く", freee: "とにかく手間なく終えたい", mf: "口座連携の自動化を重視" },
];

function CellValue({ value }: { value: Cell }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center">
        <Check className="size-4 text-primary" />
        <span className="sr-only">対応</span>
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">{value}</span>;
}

// freee と マネーフォワード を並べて比較するセクション（結果画面CTA②の補強）。
export function ComparisonTable() {
  return (
    <div className="mt-5 rounded-2xl border bg-card p-4 sm:p-5">
      <p className="text-center text-sm font-bold">
        人気のクラウド会計ソフトを比較
      </p>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        どちらも「撮るだけ・繋ぐだけ」で経理を自動化できます
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-1/2 p-2 text-left font-medium text-muted-foreground" />
              <th className="p-2 text-center">
                <span className="font-bold">freee</span>
                <span className="mt-1 block text-[10px] font-medium text-primary">
                  おすすめ
                </span>
              </th>
              <th className="p-2 text-center font-bold">マネーフォワード</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((f) => (
              <tr key={f.label} className="border-t">
                <td className="p-2 text-left">{f.label}</td>
                <td className="bg-primary/5 p-2 text-center align-middle">
                  <CellValue value={f.freee} />
                </td>
                <td className="p-2 text-center align-middle">
                  <CellValue value={f.mf} />
                </td>
              </tr>
            ))}
            <tr className="border-t">
              <td className="p-2" />
              <td className="bg-primary/5 p-2 text-center">
                <a
                  href={PRIMARY_AFFILIATE.url}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm" }), "w-full")}
                >
                  無料で試す
                  <ArrowRight className="size-4" />
                </a>
              </td>
              <td className="p-2 text-center">
                <a
                  href={SECONDARY_AFFILIATE.url}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }), "w-full")}
                >
                  無料で試す
                  <ArrowRight className="size-4" />
                </a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-center text-[10px] text-muted-foreground">
        ※ 機能は一般的な提供内容です。最新の詳細は各公式サイトをご確認ください。
      </p>
    </div>
  );
}
