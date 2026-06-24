import { Check, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Affiliate } from "@/lib/affiliate";
import { cn } from "@/lib/utils";

type Props = {
  affiliate: Affiliate;
  /** 主力案件を強調表示するか */
  highlight?: boolean;
  ctaLabel?: string;
};

// 結果画面（CTA②）で使うアフィリエイト訴求カード。
export function AffiliateCard({ affiliate, highlight = false, ctaLabel = "無料で試す" }: Props) {
  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-2xl border p-5",
        highlight
          ? "border-primary bg-primary/5 shadow-sm"
          : "border-border bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{affiliate.name}</p>
        {highlight && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
            おすすめ
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{affiliate.pitch}</p>

      <ul className="mt-4 space-y-2">
        {affiliate.benefits.map((b) => (
          <li key={b} className="flex items-start gap-2 text-sm">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{b}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex-1" />
      <a
        href={affiliate.url}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className={cn(
          buttonVariants({ variant: highlight ? "default" : "outline" }),
          "w-full",
        )}
      >
        {ctaLabel}
        <ArrowRight className="size-4" />
      </a>

      {/* A8インプレッション計測用の1×1ピクセル（取得済みの枠のみ表示時に発火） */}
      {affiliate.impressionPixel && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={affiliate.impressionPixel}
          width={1}
          height={1}
          alt=""
          aria-hidden="true"
          className="absolute h-px w-px opacity-0"
        />
      )}
    </div>
  );
}
