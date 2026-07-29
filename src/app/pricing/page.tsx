"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button, buttonVariants } from "@/components/ui/button";

type Plan = "monthly" | "yearly";

const BENEFITS = [
  "毎月の抽出が実質無制限（フェアユース上限 月150枚）",
  "抽出した明細をアカウントに保存・同期",
  "パソコンとアプリ（今後提供）で共有",
  "無料枠（月15枚）の上限を気にせず利用",
];

export default function PricingPage() {
  const { user, plan, getIdToken } = useAuth();

  const [busy, setBusy] = useState<Plan | "portal" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(selected: Plan) {
    setError(null);
    setBusy(selected);
    try {
      const token = await getIdToken();
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ plan: selected }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url as string;
        return;
      }
      setError(data?.error ?? "決済ページへ進めませんでした。");
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください。");
    } finally {
      setBusy(null);
    }
  }

  async function openPortal() {
    setError(null);
    setBusy("portal");
    try {
      const token = await getIdToken();
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url as string;
        return;
      }
      setError(data?.error ?? "管理ページへ進めませんでした。");
    } catch {
      setError("通信に失敗しました。");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          トップに戻る
        </Link>

        <div className="text-center">
          <h1 className="text-2xl font-bold sm:text-3xl">プラン</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
            無料でも毎月15枚まで利用できます。枚数を気にせず使いたい方は有料プランへ。
            領収書画像は保存せず、抽出後のデータのみアカウントに保存します。
          </p>
        </div>

        {!user && (
          <div className="mx-auto mt-8 max-w-md rounded-xl border bg-card p-5 text-center">
            <p className="text-sm text-muted-foreground">
              ご登録にはログインが必要です。
            </p>
            <Link href="/login" className={`mt-3 ${buttonVariants({ variant: "default" })}`}>
              ログイン / 新規登録
            </Link>
          </div>
        )}

        {user && plan === "paid" && (
          <div className="mx-auto mt-8 max-w-md rounded-xl border border-primary/40 bg-primary/5 p-5 text-center">
            <p className="font-semibold text-primary">現在、有料プランをご利用中です。</p>
            <Button
              variant="outline"
              className="mt-3"
              disabled={busy !== null}
              onClick={() => void openPortal()}
            >
              サブスクリプションを管理
            </Button>
          </div>
        )}

        {error && <p className="mt-6 text-center text-sm text-destructive">{error}</p>}

        {/* プランカード */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <PlanCard
            title="月額プラン"
            price="¥580"
            unit="/ 月"
            highlight={false}
            disabled={!user || plan === "paid" || busy !== null}
            loading={busy === "monthly"}
            onSelect={() => void startCheckout("monthly")}
          />
          <PlanCard
            title="年額プラン"
            price="¥3,800"
            unit="/ 年"
            note="月あたり約¥317（2ヶ月分お得）"
            highlight
            disabled={!user || plan === "paid" || busy !== null}
            loading={busy === "yearly"}
            onSelect={() => void startCheckout("yearly")}
          />
        </div>

        <ul className="mx-auto mt-8 max-w-md space-y-2">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          決済は Stripe を通じて安全に処理されます。カード情報が当サイトに保存されることはありません。
          いつでも解約でき、解約後は無料プランに戻ります。
        </p>
      </div>
    </main>
  );
}

function PlanCard({
  title,
  price,
  unit,
  note,
  highlight,
  disabled,
  loading,
  onSelect,
}: {
  title: string;
  price: string;
  unit: string;
  note?: string;
  highlight: boolean;
  disabled: boolean;
  loading: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      className={`rounded-2xl border p-6 ${
        highlight ? "border-primary/50 bg-primary/5" : "bg-card"
      }`}
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-2">
        <span className="text-3xl font-bold">{price}</span>
        <span className="ml-1 text-sm text-muted-foreground">{unit}</span>
      </p>
      {note && <p className="mt-1 text-xs text-primary">{note}</p>}
      <Button
        className="mt-4 w-full"
        variant={highlight ? "default" : "outline"}
        disabled={disabled}
        onClick={onSelect}
      >
        {loading ? "処理中…" : "このプランにする"}
      </Button>
    </div>
  );
}
