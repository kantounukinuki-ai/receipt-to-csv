// ============================================================
// Firestore データモデルの単一情報源（Web・アプリ・サーバーで共有）
// ------------------------------------------------------------
// 財務データを扱うため、コレクション名・上限・型をここに集約する。
// タイムスタンプ型は環境依存（server=firebase-admin / client=firebase）なので
// 型としては loose に扱い、境界でマッピングする。
// ============================================================

// --- プラン ---
export const PLAN = { FREE: "free", PAID: "paid" } as const;
export type Plan = (typeof PLAN)[keyof typeof PLAN];

// 月間の抽出上限（★API原価制御の要）。free=無料枠、paid=フェアユース上限。
export const MONTHLY_LIMIT = {
  free: 15,
  paid: 150,
} as const satisfies Record<Plan, number>;

// 未ログイン（匿名）の1日あたり上限。環境変数 ANON_DAILY_LIMIT で上書き可。
export const ANON_DAILY_LIMIT_DEFAULT = 3;

// --- コレクション名 ---
export const USERS_COLLECTION = "users";
export const RECEIPTS_SUBCOLLECTION = "receipts";
export const ANON_USAGE_COLLECTION = "anonUsage";

// --- ドキュメント型 ---
export type ReceiptStatus = "draft" | "confirmed";
export type SubscriptionProvider = "apple" | "stripe";

// タイムスタンプは server(admin) と client(firebase) で実体が異なるため汎用化。
// いずれも { toMillis(): number } を満たす（Firestore Timestamp）。
export type TimestampLike = { toMillis(): number };

// users/{uid}
export type UserDoc = {
  plan: Plan;
  usageThisMonth: number;
  usageResetAt: TimestampLike; // これを過ぎたら usageThisMonth を 0 にリセット
  subscription?: {
    provider: SubscriptionProvider;
    status: string; // "active" | "expired" | "canceled" 等（各課金元の状態）
    expiresAt?: TimestampLike | null;
  };
  createdAt: TimestampLike;
};

// users/{uid}/receipts/{id} — ★画像は保存しない。抽出後の構造化データのみ。
export type ReceiptDoc = {
  date: string; // YYYY-MM-DD
  amount: number; // 税込総額
  payee: string; // 支払先
  account: string; // 勘定科目
  invoiceNumber: string; // 適格請求書発行事業者の登録番号（APIの registrationNumber に対応）
  taxRate: string; // "10%" / "8%" / "10%・8%" / "対象外" / ""
  taxAmount: number; // 消費税額
  needsReview: boolean; // 要確認フラグ（AIが自信を持てなかった項目がある）
  status: ReceiptStatus; // "draft"（未確認）| "confirmed"（確定）
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
};
