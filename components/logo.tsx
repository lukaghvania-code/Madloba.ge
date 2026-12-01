import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  locale,
  className,
  tone = "dark",
}: {
  locale: string;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href={`/${locale}`}
      className={cn("group flex items-center gap-2.5", className)}
      aria-label="Bazari — home"
    >
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-brand text-white shadow-sm transition group-hover:bg-brand-dark">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M4 9.5 6 4h12l2 5.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 9.5h14V20H5z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M9.5 20v-5.5h5V20" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[17px] font-semibold tracking-tight",
            tone === "light" ? "text-white" : "text-ink",
          )}
        >
          {locale === "ka" ? "ბაზარი" : "Bazari"}
        </span>
        <span
          className={cn(
            "mt-1 hidden text-[10px] font-medium uppercase tracking-[0.18em] sm:block",
            tone === "light" ? "text-white/60" : "text-muted",
          )}
        >
          Marketplace
        </span>
      </span>
    </Link>
  );
}
