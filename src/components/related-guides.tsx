import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { otherGuides } from "@/lib/guides";

// ガイド記事どうしの内部リンク（回遊性・SEOの内部リンク強化）。
export function RelatedGuides({ currentSlug }: { currentSlug: string }) {
  const guides = otherGuides(currentSlug);
  if (guides.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">関連ガイド</h2>
      <ul className="space-y-2">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link
              href={g.slug}
              className="flex items-start gap-2 rounded-xl border bg-card p-4 hover:border-primary/50"
            >
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                <span className="font-semibold">{g.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {g.description}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
