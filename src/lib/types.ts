// 「要確認」ハイライトの対象となる中核フィールド。
// 税区分・インボイス番号は空欄が正常なケースも多いため、ここには含めない。
export type ReceiptField = "date" | "amount" | "payee" | "account";

// 領収書1枚から抽出されるデータの型
// Phase 3 で Anthropic Vision API から返るJSONもこの形に合わせる
export type ReceiptRow = {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // 金額（税込総額）
  payee: string; // 支払先
  account: string; // 推測される勘定科目
  // --- インボイス制度・確定申告向けの追加項目 ---
  registrationNumber: string; // 適格請求書発行事業者の登録番号（"T"＋13桁）。無ければ ""
  taxRate: string; // 適用税率区分（"10%" / "8%" / "10%・8%" / "対象外" / ""）
  taxAmount: number; // 消費税額（円）。読み取れなければ 0
  // AIが自信を持てなかった（要確認の）フィールド名。ユーザーに目視確認を促す。
  needsReview?: ReceiptField[];
};

// 税率区分の候補（手動修正時のサジェスト用）
export const TAX_RATE_OPTIONS = ["10%", "8%", "10%・8%", "対象外"] as const;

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
