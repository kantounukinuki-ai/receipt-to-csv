import type { ReceiptRow } from "./types";

// Phase 2 用のダミー抽出結果。
// Phase 3 で Anthropic Vision API のレスポンスに差し替える。
// 画面遷移・テーブル編集・CSV出力の確認のため、
// あえて「ちょっと誤認識していそうな1行」も混ぜてある（手動修正のUX確認用）。
export const DUMMY_RECEIPT_ROWS: ReceiptRow[] = [
  {
    id: "row-1",
    date: "2026-05-12",
    amount: 3850,
    payee: "セブンイレブン 渋谷桜丘町店",
    account: "消耗品費",
  },
  {
    id: "row-2",
    date: "2026-05-18",
    amount: 12800,
    payee: "JR東日本 新宿駅",
    account: "旅費交通費",
  },
  {
    id: "row-3",
    date: "2026-05-23",
    amount: 6600,
    payee: "スターバックス コーヒー 品川店",
    account: "会議費",
  },
  {
    id: "row-4",
    date: "2026-06-02",
    amount: 1480,
    payee: "Amazon.co.jp",
    account: "新聞図書費",
  },
];
