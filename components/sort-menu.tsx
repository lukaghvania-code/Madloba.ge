import Link from "next/link";
import { ArrowUpDown, Check } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SORTS = ["relevance", "newest", "popular", "price_asc", "price_desc"] as const;

export function SortMenu({
  current,
  hrefFor,
  t,
}: {
  current: string;
  hrefFor: (sort: string) => string;
  t: Dictionary;
}) {
  const labels: Record<string, string> = {
    relevance: t.search.relevance,
    newest: t.search.newest,
    popular: t.search.popular,
    price_asc: t.search.priceAsc,
    price_desc: t.search.priceDesc,
  };

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-[12px] font-medium transition hover:border-brand/30 [&::-webkit-details-marker]:hidden">
        <ArrowUpDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
        <span className="text-muted">{t.common.sortBy}:</span>
        {labels[current] ?? labels.relevance}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-lift">
        {SORTS.map((sort) => (
          <Link
            key={sort}
            href={hrefFor(sort)}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2 text-[13px] hover:bg-canvas",
              sort === current && "text-brand",
            )}
          >
            {labels[sort]}
            {sort === current ? <Check className="h-3.5 w-3.5" /> : null}
          </Link>
        ))}
      </div>
    </details>
  );
}
