import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";

export function Pagination({
  page,
  pages,
  hrefFor,
  t,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
  t: Dictionary;
}) {
  if (pages <= 1) return null;

  const numbers: (number | "gap")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) numbers.push(i);
    else if (numbers[numbers.length - 1] !== "gap") numbers.push("gap");
  }

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-brand/30 hover:text-brand"
          aria-label={t.common.previous}
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
      ) : null}
      {numbers.map((n, index) =>
        n === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={n}
            href={hrefFor(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(
              "grid h-9 min-w-9 place-items-center rounded-full border px-2 text-[13px] tabular-nums transition",
              n === page
                ? "border-brand bg-brand font-semibold text-white"
                : "border-line bg-surface text-ink hover:border-brand/30 hover:text-brand",
            )}
          >
            {n}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link
          href={hrefFor(page + 1)}
          className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-brand/30 hover:text-brand"
          aria-label={t.common.next}
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : null}
    </nav>
  );
}
