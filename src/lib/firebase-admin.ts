// ============================================================
// Firebase Admin SDK 初期化（サーバー専用）
// ------------------------------------------------------------
// /api/extract の IDトークン検証・Firestore 読み書きに使う。
// サービスアカウント資格情報は環境変数から読む（鍵はコミットしない）。
//   FIREBASE_PROJECT_ID
//   FIREBASE_CLIENT_EMAIL
//   FIREBASE_PRIVATE_KEY   ← 改行を \n にエスケープして1行で格納（下で復元）
// 未設定なら null を返し、呼び出し側は「認証機能オフ」として扱う
// （＝Firebase未構成でも既存の匿名利用は壊れない）。
// ============================================================

import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function readServiceAccount() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) return null;
  // Vercel等の環境変数は改行を \n として保存するため復元する
  privateKey = privateKey.replace(/\\n/g, "\n");
  return { projectId, clientEmail, privateKey };
}

let cachedApp: App | null = null;

export function getAdminApp(): App | null {
  if (cachedApp) return cachedApp;
  if (getApps().length) {
    cachedApp = getApps()[0]!;
    return cachedApp;
  }
  const sa = readServiceAccount();
  if (!sa) return null; // 未構成
  cachedApp = initializeApp({ credential: cert(sa) });
  return cachedApp;
}

export function isAdminConfigured(): boolean {
  return getAdminApp() !== null;
}

export function adminAuth() {
  const app = getAdminApp();
  if (!app) throw new Error("Firebase Admin is not configured");
  return getAuth(app);
}

export function adminDb() {
  const app = getAdminApp();
  if (!app) throw new Error("Firebase Admin is not configured");
  return getFirestore(app);
}
