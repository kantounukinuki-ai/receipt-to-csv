"use client";

import Link from "next/link";
import { LogIn, ListChecks } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button, buttonVariants } from "@/components/ui/button";

// ページヘッダ右側のアカウント表示。
// ログイン機能未設定時は何も出さず、従来の匿名UXを維持する。
export function AccountMenu() {
  const { configured, ready, user, plan, remaining, limit, signOutUser } = useAuth();

  if (!configured || !ready) return null;

  if (!user) {
    return (
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <LogIn className="size-4" />
        ログイン
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-xs text-muted-foreground sm:inline">
        今月 残り{" "}
        <span className="font-semibold text-foreground">{remaining}</span>/{limit}枚
        {plan === "paid" ? "（有料）" : ""}
      </span>
      <Link href="/receipts" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ListChecks className="size-4" />
        明細
      </Link>
      <Button variant="ghost" size="sm" onClick={() => void signOutUser()}>
        ログアウト
      </Button>
    </div>
  );
}
