// ============================================================
// Stripe Webhook：課金状態を Firestore の plan フラグに集約する。
// ------------------------------------------------------------
// エンタイトルメントは users/{uid}.plan に一元化（Apple IAP でも同じフラグを更新）。
// 署名検証のため raw body を使う。runtime=nodejs 必須。
// ============================================================
import type Stripe from "stripe";
import { Timestamp } from "firebase-admin/firestore";
import { getStripe } from "@/lib/stripe";
import { adminDb, isAdminConfigured } from "@/lib/firebase-admin";
import { PLAN, USERS_COLLECTION, type Plan } from "@/lib/firestore-schema";

export const runtime = "nodejs";

type PlanExtra = {
  customerId?: string;
  status?: string;
  expiresAtSec?: number | null;
};

// users/{uid} の plan / subscription を更新（merge）
async function setPlan(uid: string, plan: Plan, extra: PlanExtra = {}): Promise<void> {
  const subscription: Record<string, unknown> = { provider: "stripe" };
  if (extra.status) subscription.status = extra.status;
  subscription.expiresAt =
    extra.expiresAtSec != null ? Timestamp.fromMillis(extra.expiresAtSec * 1000) : null;

  const update: Record<string, unknown> = { plan, subscription };
  if (extra.customerId) update.stripeCustomerId = extra.customerId;

  await adminDb().collection(USERS_COLLECTION).doc(uid).set(update, { merge: true });
}

function customerId(
  c: string | Stripe.Customer | Stripe.DeletedCustomer | null,
): string | undefined {
  if (!c) return undefined;
  return typeof c === "string" ? c : c.id;
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return new Response("billing not configured", { status: 503 });
  }
  if (!isAdminConfigured()) {
    return new Response("admin not configured", { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return new Response("missing signature", { status: 400 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (e) {
    console.error("stripe webhook signature verification failed:", e);
    return new Response("invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const uid = s.metadata?.uid ?? s.client_reference_id ?? undefined;
        if (uid) {
          await setPlan(uid, PLAN.PAID, {
            customerId: customerId(s.customer),
            status: "active",
          });
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const uid = sub.metadata?.uid;
        if (uid) {
          const active = sub.status === "active" || sub.status === "trialing";
          // current_period_end は Stripe APIバージョンで位置が変わるため安全に読む
          const periodEnd =
            (sub as unknown as { current_period_end?: number }).current_period_end ?? null;
          await setPlan(uid, active ? PLAN.PAID : PLAN.FREE, {
            customerId: customerId(sub.customer),
            status: sub.status,
            expiresAtSec: periodEnd,
          });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const uid = sub.metadata?.uid;
        if (uid) {
          await setPlan(uid, PLAN.FREE, {
            customerId: customerId(sub.customer),
            status: "canceled",
          });
        }
        break;
      }
      default:
        // 未対応イベントは無視（200 を返してリトライを止める）
        break;
    }
  } catch (e) {
    console.error("stripe webhook handling error:", e);
    return new Response("handler error", { status: 500 });
  }

  return new Response("ok", { status: 200 });
}
