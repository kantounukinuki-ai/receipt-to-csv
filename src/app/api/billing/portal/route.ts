// Stripe カスタマーポータル（サブスク管理・解約）へのリンク作成。ログイン必須。
import { getStripe } from "@/lib/stripe";
import { authenticateUser } from "@/lib/entitlements";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { USERS_COLLECTION } from "@/lib/firestore-schema";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const stripe = getStripe();
  if (!stripe || !isAdminConfigured()) {
    return Response.json({ error: "課金機能はただいま準備中です。" }, { status: 503 });
  }

  const user = await authenticateUser(req);
  if (!user) {
    return Response.json({ error: "ログインが必要です。" }, { status: 401 });
  }

  const snap = await adminDb().collection(USERS_COLLECTION).doc(user.uid).get();
  const customerId = snap.data()?.stripeCustomerId as string | undefined;
  if (!customerId) {
    return Response.json(
      { error: "有効なサブスクリプションが見つかりません。" },
      { status: 400 },
    );
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${getSiteUrl()}/receipts`,
    });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("portal session error:", e);
    return Response.json({ error: "管理ページの作成に失敗しました。" }, { status: 502 });
  }
}
