"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Firebase の認証エラーコードを日本語に変換
function mapAuthError(e: unknown): string {
  const code =
    typeof e === "object" && e !== null && "code" in e
      ? String((e as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-email":
      return "メールアドレスの形式が正しくありません。";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "メールアドレスまたはパスワードが違います。";
    case "auth/email-already-in-use":
      return "このメールアドレスは既に登録されています。ログインをお試しください。";
    case "auth/weak-password":
      return "パスワードは6文字以上で設定してください。";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "ログインがキャンセルされました。";
    case "auth/operation-not-allowed":
      return "このログイン方法は現在無効です。時間をおいてお試しください。";
    default:
      return "ログインに失敗しました。時間をおいて再度お試しください。";
  }
}

export default function LoginPage() {
  const {
    configured,
    user,
    signInEmail,
    signUpEmail,
    signInGoogle,
    signInApple,
  } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.push("/receipts");
    } catch (e) {
      setError(mapAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          トップに戻る
        </Link>

        <h1 className="text-2xl font-bold">
          {mode === "signin" ? "ログイン" : "アカウント作成"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          ログインすると、抽出した明細をアカウントに保存し、パソコンとアプリで同期できます。
          領収書画像は保存しません。
        </p>

        {!configured && (
          <div className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900">
            ログイン機能はただいま準備中です。設定が完了するまでは、ログインなしで（保存せずに）ご利用いただけます。
          </div>
        )}

        {user ? (
          <div className="mt-6 space-y-4 rounded-xl border bg-card p-5">
            <p className="text-sm">ログイン済みです（{user.email ?? "アカウント"}）。</p>
            <div className="flex gap-2">
              <Button onClick={() => router.push("/receipts")}>明細一覧へ</Button>
              <Button variant="outline" onClick={() => router.push("/")}>
                トップへ
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {/* ソーシャル */}
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full"
                disabled={!configured || busy}
                onClick={() => run(signInGoogle)}
              >
                Googleで続ける
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={!configured || busy}
                onClick={() => run(signInApple)}
              >
                Appleで続ける
              </Button>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              または
              <span className="h-px flex-1 bg-border" />
            </div>

            {/* メール／パスワード */}
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!configured) return;
                void run(() =>
                  mode === "signin"
                    ? signInEmail(email, password)
                    : signUpEmail(email, password),
                );
              }}
            >
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="email">
                  メールアドレス
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="password">
                  パスワード
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button type="submit" className="w-full" disabled={!configured || busy}>
                {mode === "signin" ? "ログイン" : "登録する"}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              {mode === "signin" ? (
                <>
                  アカウントをお持ちでない方は{" "}
                  <button
                    className="font-medium text-primary hover:underline"
                    onClick={() => {
                      setMode("signup");
                      setError(null);
                    }}
                  >
                    新規登録
                  </button>
                </>
              ) : (
                <>
                  既にアカウントをお持ちの方は{" "}
                  <button
                    className="font-medium text-primary hover:underline"
                    onClick={() => {
                      setMode("signin");
                      setError(null);
                    }}
                  >
                    ログイン
                  </button>
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
