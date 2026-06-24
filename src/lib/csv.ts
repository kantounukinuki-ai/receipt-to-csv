import type { ReceiptRow } from "./types";

// CSVのセルをエスケープ（カンマ・改行・ダブルクォート対策）
function escapeCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * 領収書データを Excel で文字化けしない CSV（BOM付き UTF-8）に変換する。
 * - 先頭に BOM (﻿) を付与
 * - 改行は CRLF（Excel互換）
 */
export function buildCsv(rows: ReceiptRow[]): string {
  const header = ["日付", "金額", "支払先", "勘定科目"];
  const lines = [header.map(escapeCell).join(",")];

  for (const row of rows) {
    lines.push(
      [
        escapeCell(row.date),
        escapeCell(String(row.amount)),
        escapeCell(row.payee),
        escapeCell(row.account),
      ].join(","),
    );
  }

  // BOM + CRLF
  return "﻿" + lines.join("\r\n");
}

/** ブラウザで CSV をダウンロードさせる */
export function downloadCsv(rows: ReceiptRow[], filename = "receipts.csv"): void {
  const csv = buildCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
