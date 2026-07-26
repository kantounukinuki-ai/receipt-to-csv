"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import Image from "next/image";
import {
  Download,
  Trash2,
  Plus,
  CheckCircle2,
  RotateCcw,
  ScanLine,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AffiliateCard } from "@/components/affiliate-card";
import { ComparisonTable } from "@/components/comparison-table";
import type { ReceiptRow, ReceiptField } from "@/lib/types";
import { ACCOUNT_OPTIONS, TAX_RATE_OPTIONS } from "@/lib/types";
import { downloadCsv, CSV_FORMATS, type CsvFormat } from "@/lib/csv";
import { estimatePain } from "@/lib/estimate";
import { PRIMARY_AFFILIATE, SECONDARY_AFFILIATE } from "@/lib/affiliate";
import { cn } from "@/lib/utils";

// 勘定科目の妥当性チェック用（候補外＝要確認とみなす）
const ACCOUNT_SET = new Set<string>(ACCOUNT_OPTIONS);

// セル単位の「要確認」判定：AIの自己申告 ＋ 明らかな欠損のヒューリスティック。
function fieldNeedsReview(row: ReceiptRow, field: ReceiptField): boolean {
  if (row.needsReview?.includes(field)) return true;
  switch (field) {
    case "date":
      return !/^\d{4}-\d{2}-\d{2}$/.test(row.date);
    case "amount":
      return !(Number(row.amount) > 0);
    case "payee":
      return row.payee.trim() === "";
    case "account":
      return !ACCOUNT_SET.has(row.account);
    default:
      return false;
  }
}

// 要確認セルの強調スタイル
const REVIEW_CLASS = "border-amber-400 bg-amber-50 focus-visible:ring-amber-400";

type Props = {
  rows: ReceiptRow[];
  setRows: Dispatch<SetStateAction<ReceiptRow[]>>;
  previewUrl: string | null;
  onAddMore: () => void;
  onReset: () => void;
};

export function ResultView({ rows, setRows, previewUrl, onAddMore, onReset }: Props) {
  const [downloaded, setDownloaded] = useState(false);
  const [format, setFormat] = useState<CsvFormat>("general");

  function updateRow(id: string, patch: Partial<ReceiptRow>) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        // 編集された項目はAIの「要確認」申告を解除する（ヒューリスティック判定は継続）
        if (r.needsReview?.length) {
          next.needsReview = r.needsReview.filter((f) => !(f in patch));
        }
        return next;
      }),
    );
  }

  function deleteRow(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        date: "",
        amount: 0,
        payee: "",
        account: "",
        registrationNumber: "",
        taxRate: "",
        taxAmount: 0,
      },
    ]);
  }

  function handleDownload() {
    downloadCsv(rows, format);
    setDownloaded(true);
  }

  const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const pain = estimatePain(rows.length);
  const formatHint = CSV_FORMATS.find((f) => f.value === format)?.hint ?? "";

  const REVIEW_FIELDS: ReceiptField[] = ["date", "amount", "payee", "account"];
  const reviewCount = rows.reduce(
    (n, row) => n + REVIEW_FIELDS.filter((f) => fieldNeedsReview(row, f)).length,
    0,
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      {/* ヘッダ：画像プレビュー + 概要 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {previewUrl && (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border bg-muted">
              <Image
                src={previewUrl}
                alt="アップロードした領収書"
                fill
                sizes="64px"
                className="object-cover"
                unoptimized
              />
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold">抽出結果</h2>
            <p className="text-sm text-muted-foreground">
              AIが読み取った内容です。誤認識があればその場で修正できます。
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onAddMore}>
            <ScanLine className="size-4" />
            領収書を追加
          </Button>
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="size-4" />
            最初からやり直す
          </Button>
        </div>
      </div>

      {/* 要確認セルの案内（AIが自信を持てなかった項目＋欠損） */}
      {reviewCount > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            AIが読み取りに自信を持てなかった項目が{" "}
            <span className="font-semibold">{reviewCount}件</span>{" "}
            あります。<span className="font-semibold">黄色いセル</span>を確認・修正してください。
          </span>
        </div>
      )}

      {/* 編集可能テーブル（モバイルは横スクロール） */}
      <div className="overflow-x-auto rounded-xl border">
        <Table className="min-w-[980px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-40">日付</TableHead>
              <TableHead className="w-28 text-right">金額（円）</TableHead>
              <TableHead className="w-28 text-right">消費税額</TableHead>
              <TableHead className="w-28">税率</TableHead>
              <TableHead>支払先</TableHead>
              <TableHead className="w-40">勘定科目</TableHead>
              <TableHead className="w-44">登録番号（インボイス）</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Input
                    type="date"
                    value={row.date}
                    onChange={(e) => updateRow(row.id, { date: e.target.value })}
                    aria-invalid={fieldNeedsReview(row, "date")}
                    className={cn("h-9", fieldNeedsReview(row, "date") && REVIEW_CLASS)}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    inputMode="numeric"
                    value={row.amount}
                    onChange={(e) =>
                      updateRow(row.id, { amount: Number(e.target.value) })
                    }
                    aria-invalid={fieldNeedsReview(row, "amount")}
                    className={cn(
                      "h-9 text-right",
                      fieldNeedsReview(row, "amount") && REVIEW_CLASS,
                    )}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    inputMode="numeric"
                    value={row.taxAmount}
                    onChange={(e) =>
                      updateRow(row.id, { taxAmount: Number(e.target.value) })
                    }
                    placeholder="0"
                    className="h-9 text-right"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.taxRate}
                    onChange={(e) => updateRow(row.id, { taxRate: e.target.value })}
                    list="tax-rate-options"
                    placeholder="10%"
                    className="h-9"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.payee}
                    onChange={(e) => updateRow(row.id, { payee: e.target.value })}
                    placeholder="支払先"
                    aria-invalid={fieldNeedsReview(row, "payee")}
                    className={cn("h-9", fieldNeedsReview(row, "payee") && REVIEW_CLASS)}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.account}
                    onChange={(e) =>
                      updateRow(row.id, { account: e.target.value })
                    }
                    list="account-options"
                    placeholder="勘定科目"
                    aria-invalid={fieldNeedsReview(row, "account")}
                    className={cn("h-9", fieldNeedsReview(row, "account") && REVIEW_CLASS)}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.registrationNumber}
                    onChange={(e) =>
                      updateRow(row.id, { registrationNumber: e.target.value })
                    }
                    placeholder="T1234567890123"
                    className="h-9"
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteRow(row.id)}
                    aria-label="行を削除"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <datalist id="account-options">
          {ACCOUNT_OPTIONS.map((a) => (
            <option key={a} value={a} />
          ))}
        </datalist>
        <datalist id="tax-rate-options">
          {TAX_RATE_OPTIONS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>

      {/* フッタ操作行 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={addRow}>
            <Plus className="size-4" />
            行を追加
          </Button>
          <span className="text-sm text-muted-foreground">
            合計{" "}
            <span className="font-semibold text-foreground">
              ¥{total.toLocaleString("ja-JP")}
            </span>
            （{rows.length}件）
          </span>
        </div>
        <div className="flex flex-col items-stretch gap-1 sm:items-end">
          <div className="flex items-center gap-2">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as CsvFormat)}
              aria-label="CSV出力形式"
              className="h-11 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {CSV_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <Button size="lg" onClick={handleDownload} disabled={rows.length === 0}>
              <Download className="size-5" />
              CSVをダウンロード
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">列：{formatHint}</p>
        </div>
      </div>

      {/* ============ CTA②：CSV出力まわりのアフィリエイト導線 ============ */}
      <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-5 sm:p-6">
        {/* ① 痛みの数値化：抽出枚数から“自分ごとの損失時間”を逆算して提示 */}
        {pain.count > 0 && (
          <div className="mb-5 rounded-xl bg-card p-4">
            <p className="text-sm text-muted-foreground">
              この入力作業、実はこれだけの手間がかかっています
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
              <div>
                <p className="text-xs text-muted-foreground">今回</p>
                <p className="text-2xl font-bold">
                  {pain.count}
                  <span className="ml-0.5 text-base font-medium">枚</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  手入力なら約{pain.minutes}分・¥{total.toLocaleString("ja-JP")}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">毎月続けると年間</p>
                <p className="text-2xl font-bold text-primary">
                  約{pain.annualHours}
                  <span className="ml-0.5 text-base font-medium">時間</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {pain.annualReceipts}枚ぶんの入力作業
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed">
              クラウド会計ソフトなら、この<strong>年間約{pain.annualHours}時間</strong>の手入力が、
              撮影するだけで<strong>ほぼゼロ</strong>になります。
            </p>
          </div>
        )}

        {downloaded ? (
          <div className="mb-5 flex items-start gap-3 rounded-xl bg-card p-4">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold">CSVの出力が完了しました！</p>
              <p className="mt-1 text-sm text-muted-foreground">
                …でも、ここから会計ソフトへの<strong>インポート作業</strong>がまだ残っていませんか？
                最初からクラウド会計ソフトを使えば、この手間すら<strong>ゼロ</strong>になります。
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-5">
            <p className="text-lg font-bold">この作業、毎月・毎年くり返しますか？</p>
            <p className="mt-1 text-sm text-muted-foreground">
              撮影 → 解析 → 修正 → CSV出力 → 会計ソフトへ取込。
              クラウド会計ソフトなら、この一連の流れが「撮るだけ」で完結します。
            </p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <AffiliateCard
            affiliate={PRIMARY_AFFILIATE}
            highlight
            ctaLabel="無料で自動化を試す"
          />
          <AffiliateCard affiliate={SECONDARY_AFFILIATE} ctaLabel="無料プランを見る" />
        </div>

        {/* freee vs マネーフォワード 比較表（離脱前の最後の後押し） */}
        <ComparisonTable />

        <p className="mt-4 text-center text-xs text-muted-foreground">
          ※ 上記はPR表記。リンク先サービスの利用は無料で始められます。
        </p>
      </div>
    </div>
  );
}
