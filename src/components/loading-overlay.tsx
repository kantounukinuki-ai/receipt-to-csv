"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { LOADING_PITCHES, PRIMARY_AFFILIATE } from "@/lib/affiliate";
import { cn } from "@/lib/utils";

type Props = {
  /** 一括解析時の現在処理枚数（1始まり） */
  current?: number;
  /** 一括解析時の総枚数 */
  total?: number;
};

// 解析中の体感待ち時間を「課題の自覚」に変えるCTA①。
// スピナーの裏でメッセージを順送りし、最後にアフィリエイトボタンを出す。
export function LoadingOverlay({ current, total }: Props = {}) {
  const [step, setStep] = useState(0);
  const showProgress = typeof total === "number" && total > 1;

  useEffect(() => {
    if (step >= LOADING_PITCHES.length - 1) return;
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(t);
  }, [step]);

  const showCta = step >= LOADING_PITCHES.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-8 py-12 text-center">
      <div className="relative flex size-20 items-center justify-center">
        <Loader2 className="size-20 animate-spin text-primary/30" />
        <Sparkles className="absolute size-8 text-primary" />
      </div>

      <div className="min-h-24 space-y-3">
        <p className="text-sm font-medium uppercase tracking-wider text-primary">
          AI 解析中{showProgress ? `（${current} / ${total} 枚）` : ""}
        </p>
        <p className="text-lg font-semibold leading-relaxed text-foreground transition-opacity">
          {LOADING_PITCHES[step]}
        </p>
      </div>

      {/* ローディング中アフィリエイト誘導（CTA①） */}
      <div
        className={`w-full rounded-2xl border border-primary/30 bg-primary/5 p-5 text-left transition-all duration-500 ${
          showCta ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        <p className="text-sm font-semibold text-foreground">
          {PRIMARY_AFFILIATE.name}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {PRIMARY_AFFILIATE.pitch}
        </p>
        <a
          href={PRIMARY_AFFILIATE.url}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className={cn(buttonVariants({ size: "sm" }), "mt-4 w-full sm:w-auto")}
        >
          自動仕訳の仕組みを見る
          <ArrowRight className="size-4" />
        </a>
      </div>

      <p className="text-xs text-muted-foreground">
        まもなく抽出結果が表示されます…
      </p>
    </div>
  );
}
