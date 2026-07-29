// Stripe Checkout セッション作成（サブスク登録）。ログイン必須。
// 成功後、Webhook が Firestore の plan を "paid" に更新する。
import { getStripe, priceIdFor, type BillingPlan } from "@/lib/stripe";
import { authenticateUser } from "@/lib/entitlements";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return Response.json({ error: "課金機能はただいま準備中です。" }, { status: 503 });
  }

  const user = await authenticateUser(req);
  if (!user) {
    return Response.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  let body: { plan?: BillingPlan };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "リクエストが不正です。" }, { status: 400 });
  }
  const plan: BillingPlan = body.plan === "yearly" ? "yearly" : "monthly";
  const price = priceIdFor(plan);
  if (!price) {
    return Response.json({ error: "料金プランが未設定です。" }, { status: 503 });
  }

  const base = getSiteUrl();
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}/receipts?upgraded=1`,
      cancel_url: `${base}/pricing?canceled=1`,
      client_reference_id: user.uid,
      metadata: { uid: user.uid },
      subscription_data: { metadata: { uid: user.uid } },
      allow_promotion_codes: true,
      ...(user.email ? { customer_email: user.email } : {}),
    });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("checkout session error:", e);
    return Response.json(
      { error: "決済ページの作成に失敗しました。時間をおいて再度お試しください。" },
      { status: 502 },
    );
  }
}
