// 抽出データの編集対象フィールド
export type ReceiptField = "date" | "amount" | "payee" | "account";

// 領収書1枚から抽出されるデータの型
// Phase 3 で Anthropic Vision API から返るJSONもこの形に合わせる
export type ReceiptRow = {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // 金額（数値）
  payee: string; // 支払先
  account: string; // 推測される勘定科目
  // AIが自信を持てなかった（要確認の）フィールド名。ユーザーに目視確認を促す。
  needsReview?: ReceiptField[];
};

// 勘定科目の候補（手動修正時のサジェスト用）
export const ACCOUNT_OPTIONS = [
  "旅費交通費",
  "消耗品費",
  "会議費",
  "接待交際費",
  "通信費",
  "新聞図書費",
  "水道光熱費",
  "広告宣伝費",
  "福利厚生費",
  "雑費",
] as const;
