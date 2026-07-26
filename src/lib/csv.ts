import type { ReceiptRow } from "./types";

// CSVのセルをエスケープ（カンマ・改行・ダブルクォート対策）
function escapeCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

// ============================================================
// 会計ソフト別CSVフォーマット
// ------------------------------------------------------------
// freee / マネーフォワード は「CSVの列マッピング取込」に対応しているため、
// 各社で扱いやすい列構成に寄せて出力する（取込時に列を割り当てるだけ）。
// ※正式なインポートテンプレートはバージョンで変わりうるので、
//   列名の微調整が必要な場合がある旨はUIで明示する。
// 皮肉だが、この「ソフト別出力」自体が freee/MF への自然な導線にもなる。
// ============================================================
export type CsvFormat = "general" | "freee" | "mf";

export const CSV_FORMATS: {
  value: CsvFormat;
  label: string;
  hint: string;
  filename: string;
}[] = [
  {
    value: "general",
    label: "汎用CSV（Excel）",
    hint: "日付・金額・消費税額・税率・支払先・勘定科目・登録番号",
    filename: "receipts.csv",
  },
  {
    value: "freee",
    label: "freee 向け",
    hint: "収支区分・発生日・勘定科目・税率・金額・消費税額・取引先・登録番号",
    filename: "receipts_freee.csv",
  },
  {
    value: "mf",
    label: "マネーフォワード 向け",
    hint: "取引日・借方/貸方科目・金額・税率・消費税額・摘要・登録番号",
    filename: "receipts_mf.csv",
  },
];

type RowBuilder = {
  header: string[];
  row: (r: ReceiptRow) => string[];
};

const BUILDERS: Record<CsvFormat, RowBuilder> = {
  // 汎用：人が見ても分かるシンプルな構成（インボイス項目も付与）
  general: {
    header: ["日付", "金額", "消費税額", "税率", "支払先", "勘定科目", "登録番号"],
    row: (r) => [
      r.date,
      String(r.amount),
      String(r.taxAmount),
      r.taxRate,
      r.payee,
      r.account,
      r.registrationNumber,
    ],
  },
  // freee：支出取引の取込向け（収支区分は「支出」固定）
  freee: {
    header: [
      "収支区分",
      "発生日",
      "勘定科目",
      "税率",
      "金額",
      "消費税額",
      "取引先",
      "登録番号",
    ],
    row: (r) => [
      "支出",
      r.date,
      r.account,
      r.taxRate,
      String(r.amount),
      String(r.taxAmount),
      r.payee,
      r.registrationNumber,
    ],
  },
  // マネーフォワード：仕訳形式（貸方は現金支払いを既定とする）
  mf: {
    header: [
      "取引日",
      "借方勘定科目",
      "借方金額",
      "貸方勘定科目",
      "貸方金額",
      "税率",
      "消費税額",
      "摘要",
      "登録番号",
    ],
    row: (r) => [
      r.date,
      r.account,
      String(r.amount),
      "現金",
      String(r.amount),
      r.taxRate,
      String(r.taxAmount),
      r.payee,
      r.registrationNumber,
    ],
  },
};

/**
 * 領収書データを Excel で文字化けしない CSV（BOM付き UTF-8）に変換する。
 * - 先頭に BOM (﻿) を付与
 * - 改行は CRLF（Excel互換）
 * - format で会計ソフト別の列構成に切り替え
 */
export function buildCsv(rows: ReceiptRow[], format: CsvFormat = "general"): string {
  const builder = BUILDERS[format] ?? BUILDERS.general;
  const lines = [builder.header.map(escapeCell).join(",")];

  for (const row of rows) {
    lines.push(builder.row(row).map(escapeCell).join(","));
  }

  // BOM + CRLF
  return "﻿" + lines.join("\r\n");
}

/** ブラウザで CSV をダウンロードさせる */
export function downloadCsv(
  rows: ReceiptRow[],
  format: CsvFormat = "general",
  filename?: string,
): void {
  const meta = CSV_FORMATS.find((f) => f.value === format) ?? CSV_FORMATS[0];
  const csv = buildCsv(rows, format);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? meta.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
