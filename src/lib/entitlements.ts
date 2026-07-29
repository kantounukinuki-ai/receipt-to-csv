// ============================================================
// 認証＋無料枠ゲート（★API原価の暴走を防ぐ生命線）
// ------------------------------------------------------------
// /api/extract から使う。方針：
//  - 抽出「前」に上限チェック（超過ならClaudeを呼ばない）
//  - 抽出「成功後」にのみ使用回数をインクリメント
//  - 認証ユーザー：free=15枚/月, paid=150枚/月（月次リセット）
//  - 未ログイン：IP×日で少数（既定3/日）に抑制
//  - Firebase未構成時は「認証オフ・匿名は素通り」で既存挙動を維持
// ============================================================

import crypto from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminAuth, adminDb, isAdminConfigured } from "./firebase-admin";
import {
  ANON_DAILY_LIMIT_DEFAULT,
  ANON_USAGE_COLLECTION,
  MONTHLY_LIMIT,
  PLAN,
  USERS_COLLECTION,
  type Plan,
} from "./firestore-schema";

function anonDailyLimit(): number {
  const raw = Number(process.env.ANON_DAILY_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : ANON_DAILY_LIMIT_DEFAULT;
}

// --- 認証：Authorization: Bearer <FirebaseIDトークン> を検証して uid/email を返す ---
export async function authenticateUser(
  req: Request,
): Promise<{ uid: string; email?: string } | null> {
  if (!isAdminConfigured()) return null;
  const header = req.headers.get("authorization") ?? "";
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  try {
    const decoded = await adminAuth().verifyIdToken(m[1].trim());
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    // 期限切れ・改ざん等 → 未ログイン扱い
    return null;
  }
}

export async function authenticateUid(req: Request): Promise<string | null> {
  const user = await authenticateUser(req);
  return user?.uid ?? null;
}

// --- JST基準ヘルパー ---
function jstYearMonth(now: Date): { y: number; m: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  return { y, m };
}

// 翌月1日 00:00（JST）の Timestamp。JST 00:00 = UTC で前日15:00 → epoch から 9h 引く。
function nextMonthResetTs(now: Date): Timestamp {
  const { y, m } = jstYearMonth(now);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const epochMs = Date.UTC(ny, nm - 1, 1, 0, 0, 0) - 9 * 3600 * 1000;
  return Timestamp.fromMillis(epochMs);
}

function jstDayKey(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
}

// ============================================================
// 認証ユーザーの無料枠チェック（抽出前）— インクリメントはしない
// ============================================================
export type UserQuota =
  | { ok: true; plan: Plan; limit: number; used: number }
  | { ok: false; reason: "quota_exceeded"; plan: Plan; limit: number; used: number };

export async function checkUserQuota(uid: string): Promise<UserQuota> {
  const db = adminDb();
  const ref = db.collection(USERS_COLLECTION).doc(uid);
  const now = new Date();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);

    let plan: Plan = PLAN.FREE;
    let used = 0;

    if (!snap.exists) {
      // 初回アクセス：ユーザードキュメントを作成（plan=free）
      tx.set(ref, {
        plan: PLAN.FREE,
        usageThisMonth: 0,
        usageResetAt: nextMonthResetTs(now),
        createdAt: Timestamp.fromDate(now),
      });
    } else {
      const data = snap.data()!;
      plan = data.plan === PLAN.PAID ? PLAN.PAID : PLAN.FREE;
      const resetAt: Timestamp | undefined = data.usageResetAt;
      used = typeof data.usageThisMonth === "number" ? data.usageThisMonth : 0;
      if (!resetAt) {
        // usageResetAt が無い（例: 課金Webhookで先にドキュメントが作られた）場合は初期化
        tx.update(ref, { usageResetAt: nextMonthResetTs(now), usageThisMonth: used });
      } else if (resetAt.toMillis() <= now.getTime()) {
        // 月次リセット
        used = 0;
        tx.update(ref, {
          usageThisMonth: 0,
          usageResetAt: nextMonthResetTs(now),
        });
      }
    }

    const limit = MONTHLY_LIMIT[plan];
    if (used >= limit) {
      return { ok: false, reason: "quota_exceeded", plan, limit, used };
    }
    return { ok: true, plan, limit, used };
  });
}

// 抽出成功後：使用回数を +1
export async function consumeUserQuota(uid: string): Promise<void> {
  await adminDb()
    .collection(USERS_COLLECTION)
    .doc(uid)
    .update({ usageThisMonth: FieldValue.increment(1) });
}

// ============================================================
// 未ログイン（匿名）の抑制：IPハッシュ × 日 でカウント
// ============================================================
function clientIpHash(req: Request): string {
  const xff = req.headers.get("x-forwarded-for") ?? "";
  const ip = xff.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const salt = process.env.ANON_HASH_SALT ?? "receipt-to-csv";
  return crypto.createHash("sha256").update(ip + salt).digest("hex").slice(0, 32);
}

export type AnonQuota =
  | { ok: true; key: string; used: number; limit: number }
  | { ok: false; reason: "anon_limit"; used: number; limit: number };

export async function checkAnonQuota(req: Request): Promise<AnonQuota> {
  const limit = anonDailyLimit();
  // 保存先（Firestore）が無ければベストエフォートで通す（＝Firebase未構成でも既存挙動を維持）
  if (!isAdminConfigured()) {
    return { ok: true, key: "", used: 0, limit };
  }
  const key = `${clientIpHash(req)}_${jstDayKey(new Date())}`;
  const ref = adminDb().collection(ANON_USAGE_COLLECTION).doc(key);
  const snap = await ref.get();
  const used = snap.exists ? Number(snap.data()?.count ?? 0) : 0;
  if (used >= limit) {
    return { ok: false, reason: "anon_limit", used, limit };
  }
  return { ok: true, key, used, limit };
}

// 抽出成功後：匿名カウントを +1（key が空＝未構成時は何もしない）
export async function consumeAnonQuota(key: string): Promise<void> {
  if (!key) return;
  await adminDb()
    .collection(ANON_USAGE_COLLECTION)
    .doc(key)
    .set(
      { count: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
}
