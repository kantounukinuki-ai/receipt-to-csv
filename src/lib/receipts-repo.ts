"use client";

// ============================================================
// 明細リポジトリ（Web / Firestore）
// ------------------------------------------------------------
// users/{uid}/receipts の読み書き。抽出後の構造化データのみ扱う（画像は保存しない）。
// APIの ReceiptRow ⇔ Firestore の ReceiptDoc をここで相互変換する。
// ============================================================

import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { getClientDb } from "./firebase-client";
import {
  USERS_COLLECTION,
  RECEIPTS_SUBCOLLECTION,
  type ReceiptDoc,
  type ReceiptStatus,
} from "./firestore-schema";
import type { ReceiptRow } from "./types";

function receiptsCol(uid: string) {
  const db = getClientDb();
  if (!db) throw new Error("Firestore が設定されていません。");
  return collection(db, USERS_COLLECTION, uid, RECEIPTS_SUBCOLLECTION);
}

// ReceiptRow（API/画面）→ Firestore 保存用（登録番号=invoiceNumber、要確認はbool化）
function rowToDoc(row: ReceiptRow) {
  return {
    date: row.date,
    amount: row.amount,
    payee: row.payee,
    account: row.account,
    invoiceNumber: row.registrationNumber,
    taxRate: row.taxRate,
    taxAmount: row.taxAmount,
    needsReview: (row.needsReview?.length ?? 0) > 0,
    status: "draft" as ReceiptStatus,
  };
}

// 画面で扱う保存済み明細（ReceiptRow 互換 ＋ docId/status/作成時刻）
export type StoredReceipt = {
  id: string;
  docId: string;
  date: string;
  amount: number;
  payee: string;
  account: string;
  registrationNumber: string;
  taxRate: string;
  taxAmount: number;
  status: ReceiptStatus;
  createdAtMs: number;
};

// 抽出結果をまとめて保存。保存件数を返す。
export async function saveReceipts(uid: string, rows: ReceiptRow[]): Promise<number> {
  let saved = 0;
  for (const row of rows) {
    await addDoc(receiptsCol(uid), {
      ...rowToDoc(row),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    saved += 1;
  }
  return saved;
}

// 明細一覧（日付降順）
export async function listReceipts(uid: string): Promise<StoredReceipt[]> {
  const snap = await getDocs(query(receiptsCol(uid), orderBy("date", "desc")));
  return snap.docs.map((d) => {
    const data = d.data() as Partial<ReceiptDoc>;
    return {
      id: d.id,
      docId: d.id,
      date: typeof data.date === "string" ? data.date : "",
      amount: Number(data.amount ?? 0),
      payee: typeof data.payee === "string" ? data.payee : "",
      account: typeof data.account === "string" ? data.account : "",
      registrationNumber: typeof data.invoiceNumber === "string" ? data.invoiceNumber : "",
      taxRate: typeof data.taxRate === "string" ? data.taxRate : "",
      taxAmount: Number(data.taxAmount ?? 0),
      status: data.status === "confirmed" ? "confirmed" : "draft",
      createdAtMs: data.createdAt?.toMillis?.() ?? 0,
    };
  });
}

// 明細の部分更新（編集・確定）
export async function updateReceiptFields(
  uid: string,
  docId: string,
  patch: Partial<Omit<ReceiptDoc, "createdAt" | "updatedAt">>,
): Promise<void> {
  const db = getClientDb();
  if (!db) throw new Error("Firestore が設定されていません。");
  await updateDoc(doc(db, USERS_COLLECTION, uid, RECEIPTS_SUBCOLLECTION, docId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

// 明細の削除
export async function deleteReceipt(uid: string, docId: string): Promise<void> {
  const db = getClientDb();
  if (!db) throw new Error("Firestore が設定されていません。");
  await deleteDoc(doc(db, USERS_COLLECTION, uid, RECEIPTS_SUBCOLLECTION, docId));
}

// StoredReceipt → CSV 用 ReceiptRow
export function storedToRow(s: StoredReceipt): ReceiptRow {
  return {
    id: s.docId,
    date: s.date,
    amount: s.amount,
    payee: s.payee,
    account: s.account,
    registrationNumber: s.registrationNumber,
    taxRate: s.taxRate,
    taxAmount: s.taxAmount,
  };
}
