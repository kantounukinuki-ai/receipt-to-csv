// ============================================================
// Stripe サーバークライアント（Web課金）
// ------------------------------------------------------------
// 未設定なら null を返し、課金機能は 503（準備中）扱いにする。
//   STRIPE_SECRET_KEY        … シークレットキー
//   STRIPE_PRICE_MONTHLY     … 月額 ¥580 の price ID
//   STRIPE_PRICE_YEARLY      … 年額 ¥3,800 の price ID
//   STRIPE_WEBHOOK_SECRET    … Webhook 署名シークレット（webhookルートで使用）
// ============================================================

import Stripe from "stripe";

let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!cached) cached = new Stripe(key);
  return cached;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export type BillingPlan = "monthly" | "yearly";

export function priceIdFor(plan: BillingPlan): string | undefined {
  return plan === "yearly"
    ? process.env.STRIPE_PRICE_YEARLY
    : process.env.STRIPE_PRICE_MONTHLY;
}
