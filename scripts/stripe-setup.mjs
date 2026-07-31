// ============================================================
// Stripe 初期設定を自動化（商品・価格・Webhook をまとめて作成）
// ------------------------------------------------------------
// 使い方:
//   1) .env.local に STRIPE_SECRET_KEY を記入（テストなら sk_test_..., 本番なら sk_live_...）
//      任意: WEBHOOK_URL（既定 https://aidevelope.jp/api/stripe/webhook）
//   2) node scripts/stripe-setup.mjs
//   → 月額¥580 / 年額¥3,800 の価格と Webhook を作成し、環境変数を出力します。
//
// 冪等性: 既存の同名商品・同条件価格・同URLのWebhookがあれば再利用します
//         （何度実行しても重複を作りません）。
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Stripe from "stripe";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_TAG = "receipt-raku"; // 商品を識別するためのメタデータ
const DEFAULT_WEBHOOK_URL = "https://aidevelope.jp/api/stripe/webhook";
const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  const envPath = path.join(PROJECT_ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return undefined;
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    if (line.slice(0, eq).trim() !== key) continue;
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    return v;
  }
  return undefined;
}

async function findOrCreateProduct(stripe) {
  const list = await stripe.products.list({ limit: 100, active: true });
  const existing = list.data.find((p) => p.metadata?.app === APP_TAG);
  if (existing) {
    console.log(`• 商品を再利用: ${existing.id}`);
    return existing;
  }
  const product = await stripe.products.create({
    name: "領収書らくらくCSV 有料プラン",
    description: "月150枚まで（フェアユース）・明細のアカウント保存と同期",
    metadata: { app: APP_TAG },
  });
  console.log(`• 商品を作成: ${product.id}`);
  return product;
}

async function findOrCreatePrice(stripe, product, interval, amount, nickname) {
  const list = await stripe.prices.list({ product: product.id, active: true, limit: 100 });
  const existing = list.data.find(
    (p) =>
      p.recurring?.interval === interval &&
      p.unit_amount === amount &&
      p.currency === "jpy",
  );
  if (existing) {
    console.log(`• 価格を再利用 (${nickname}): ${existing.id}`);
    return existing;
  }
  const price = await stripe.prices.create({
    product: product.id,
    currency: "jpy", // JPYはゼロ十進 → unit_amount がそのまま円
    unit_amount: amount,
    recurring: { interval },
    nickname,
    metadata: { app: APP_TAG },
  });
  console.log(`• 価格を作成 (${nickname}): ${price.id}`);
  return price;
}

async function ensureWebhook(stripe, url) {
  const list = await stripe.webhookEndpoints.list({ limit: 100 });
  const existing = list.data.find((w) => w.url === url);
  if (existing) {
    console.log(`• Webhookは既に存在: ${existing.id}`);
    console.log(
      "  ↳ 署名シークレット(whsec_...)は作成時のみ取得可能です。" +
        "\n    値が不明な場合は Stripeダッシュボード → Developers → Webhooks →" +
        "\n    この宛先 → 「Signing secret」の Reveal で確認してください。",
    );
    return null; // 既存はsecret取得不可
  }
  const created = await stripe.webhookEndpoints.create({
    url,
    enabled_events: WEBHOOK_EVENTS,
    description: "領収書らくらくCSV entitlement sync",
  });
  console.log(`• Webhookを作成: ${created.id}`);
  return created.secret; // whsec_...
}

async function main() {
  const key = readEnv("STRIPE_SECRET_KEY");
  if (!key) {
    console.error("✗ STRIPE_SECRET_KEY が見つかりません（.env.local に記入してください）。");
    process.exit(1);
  }
  const mode = key.startsWith("sk_live_") ? "LIVE(本番)" : "TEST(テスト)";
  const webhookUrl = readEnv("WEBHOOK_URL") || DEFAULT_WEBHOOK_URL;
  console.log(`\nStripe モード: ${mode}\nWebhook URL : ${webhookUrl}\n`);

  const stripe = new Stripe(key);

  const product = await findOrCreateProduct(stripe);
  const monthly = await findOrCreatePrice(stripe, product, "month", 580, "月額プラン");
  const yearly = await findOrCreatePrice(stripe, product, "year", 3800, "年額プラン");
  const webhookSecret = await ensureWebhook(stripe, webhookUrl);

  console.log("\n================ 環境変数（Vercel と .env.local に設定）================\n");
  console.log(`STRIPE_PRICE_MONTHLY=${monthly.id}`);
  console.log(`STRIPE_PRICE_YEARLY=${yearly.id}`);
  if (webhookSecret) {
    console.log(`STRIPE_WEBHOOK_SECRET=${webhookSecret}`);
  } else {
    console.log("STRIPE_WEBHOOK_SECRET=（既存Webhookのため上記の手順でRevealして取得）");
  }
  console.log("STRIPE_SECRET_KEY=（.env.localに入れた値をVercelにも設定）");
  console.log("\n※ Vercelに設定後は再デプロイしてください。\n");
}

main().catch((e) => {
  console.error("Stripe設定エラー:", e?.message || e);
  process.exit(1);
});
