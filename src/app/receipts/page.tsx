"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Pencil, Trash2, Check, X, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  listReceipts,
  deleteReceipt,
  updateReceiptFields,
  storedToRow,
  type StoredReceipt,
} from "@/lib/receipts-repo";
import { downloadCsv, CSV_FORMATS, type CsvFormat } from "@/lib/csv";
import { TAX_RATE_OPTIONS, ACCOUNT_OPTIONS } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type StatusFilter = "all" | "draft" | "confirmed";

export default function ReceiptsPage() {
  const { ready, user, plan, remaining, limit } = useAuth();

  const [items, setItems] = useState<StoredReceipt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [format, setFormat] = useState<CsvFormat>("general");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StoredReceipt | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setItems(await listReceipts(user.uid));
    } catch (e) {
      console.error(e);
      setError("明細の読み込みに失敗しました。時間をおいて再度お試しください。");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void refresh();
  }, [user, refresh]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (from && r.date < from) return false;
      if (to && r.date > to) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [items, from, to, statusFilter]);

  const total = useMemo(
    () => filtered.reduce((sum, r) => sum + (r.amount || 0), 0),
    [filtered],
  );

  async function onDelete(docId: string) {
    if (!user) return;
    if (!confirm("この明細を削除しますか？")) return;
    try {
      await deleteReceipt(user.uid, docId);
      setItems((prev) => prev.filter((r) => r.docId !== docId));
    } catch {
      setError("削除に失敗しました。");
    }
  }

  async function onToggleStatus(r: StoredReceipt) {
    if (!user) return;
    const next = r.status === "confirmed" ? "draft" : "confirmed";
    try {
      await updateReceiptFields(user.uid, r.docId, { status: next });
      setItems((prev) =>
        prev.map((x) => (x.docId === r.docId ? { ...x, status: next } : x)),
      );
    } catch {
      setError("状態の更新に失敗しました。");
    }
  }

  function startEdit(r: StoredReceipt) {
    setEditingId(r.docId);
    setDraft({ ...r });
  }

  async function saveEdit() {
    if (!user || !draft) return;
    try {
      await updateReceiptFields(user.uid, draft.docId, {
        date: draft.date,
        amount: Number(draft.amount) || 0,
        payee: draft.payee,
        account: draft.account,
        invoiceNumber: draft.registrationNumber,
        taxRate: draft.taxRate,
        taxAmount: Number(draft.taxAmount) || 0,
      });
      setItems((prev) => prev.map((x) => (x.docId === draft.docId ? draft : x)));
      setEditingId(null);
      setDraft(null);
    } catch {
      setError("保存に失敗しました。");
    }
  }

  function exportCsv() {
    if (filtered.length === 0) return;
    const meta = CSV_FORMATS.find((f) => f.value === format) ?? CSV_FORMATS[0];
    downloadCsv(filtered.map(storedToRow), format, meta.filename);
  }

  // --- 認証ガード ---
  if (!ready) {
    return (
      <main className="flex-1">
        <div className="mx-auto max-w-md px-4 py-16 text-center text-muted-foreground">
          読み込み中…
        </div>
      </main>
    );
  }
  if (!user) {
    return (
      <main className="flex-1">
        <div className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
          <h1 className="text-xl font-bold">明細一覧</h1>
          <p className="text-sm text-muted-foreground">
            明細の保存・同期にはログインが必要です。
          </p>
          <Link href="/login" className={buttonVariants({ variant: "default" })}>
            ログイン / 新規登録
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          トップに戻る
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">明細一覧</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              抽出した明細をアカウントに同期。編集・確定して期間ごとにCSV書き出しできます。
            </p>
          </div>
          <div className="rounded-lg border bg-card px-3 py-2 text-sm">
            今月 残り <span className="font-semibold">{remaining}</span>/{limit}枚
            {plan === "free" && (
              <Link href="/pricing" className="ml-2 text-xs text-primary hover:underline">
                アップグレード（月150枚）
              </Link>
            )}
          </div>
        </div>

        {/* フィルタ＆書き出し */}
        <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">開始日</span>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">終了日</span>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">状態</span>
            <select
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="all">すべて</option>
              <option value="draft">未確認</option>
              <option value="confirmed">確定</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">CSV形式</span>
            <select
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
              value={format}
              onChange={(e) => setFormat(e.target.value as CsvFormat)}
            >
              {CSV_FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <Button onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="size-4" />
            CSV書き出し（{filtered.length}件）
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw className="size-4" />
            更新
          </Button>
        </div>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        {/* 合計 */}
        <p className="mt-4 text-sm text-muted-foreground">
          表示 {filtered.length}件・合計金額{" "}
          <span className="font-semibold text-foreground">
            ¥{total.toLocaleString("ja-JP")}
          </span>
        </p>

        {/* 一覧 */}
        <div className="mt-3 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2">日付</th>
                <th className="px-3 py-2">金額</th>
                <th className="px-3 py-2">消費税</th>
                <th className="px-3 py-2">税率</th>
                <th className="px-3 py-2">支払先</th>
                <th className="px-3 py-2">勘定科目</th>
                <th className="px-3 py-2">登録番号</th>
                <th className="px-3 py-2">状態</th>
                <th className="px-3 py-2 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                    明細がありません。トップで領収書を読み取ると、ここに保存されます。
                  </td>
                </tr>
              )}

              {filtered.map((r) =>
                editingId === r.docId && draft ? (
                  <tr key={r.docId} className="bg-primary/5 align-top">
                    <td className="px-2 py-2">
                      <Input
                        type="date"
                        value={draft.date}
                        onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        type="number"
                        value={draft.amount}
                        onChange={(e) =>
                          setDraft({ ...draft, amount: Number(e.target.value) })
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        type="number"
                        value={draft.taxAmount}
                        onChange={(e) =>
                          setDraft({ ...draft, taxAmount: Number(e.target.value) })
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                        value={draft.taxRate}
                        onChange={(e) => setDraft({ ...draft, taxRate: e.target.value })}
                      >
                        <option value="">-</option>
                        {TAX_RATE_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        value={draft.payee}
                        onChange={(e) => setDraft({ ...draft, payee: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                        value={draft.account}
                        onChange={(e) => setDraft({ ...draft, account: e.target.value })}
                      >
                        <option value="">-</option>
                        {ACCOUNT_OPTIONS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        value={draft.registrationNumber}
                        onChange={(e) =>
                          setDraft({ ...draft, registrationNumber: e.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">編集中</td>
                    <td className="px-2 py-2">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" onClick={() => void saveEdit()}>
                          <Check className="size-4" />
                          保存
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingId(null);
                            setDraft(null);
                          }}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={r.docId} className="align-top">
                    <td className="px-3 py-2 whitespace-nowrap">{r.date || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      ¥{r.amount.toLocaleString("ja-JP")}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.taxAmount ? `¥${r.taxAmount.toLocaleString("ja-JP")}` : "—"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.taxRate || "—"}</td>
                    <td className="px-3 py-2">{r.payee || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.account || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.registrationNumber || "—"}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => void onToggleStatus(r)}
                        className={
                          r.status === "confirmed"
                            ? "rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                            : "rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                        }
                        title="クリックで確定/未確認を切り替え"
                      >
                        {r.status === "confirmed" ? "確定" : "未確認"}
                      </button>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex justify-end gap-1">
                        <Button size="icon-sm" variant="ghost" onClick={() => startEdit(r)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => void onDelete(r.docId)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
