import Link from "next/link";
import { headers } from "next/headers";
import { SearchX } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function LocaleNotFound() {
  const requestHeaders = await headers();
  const locale = normalizeLocale(requestHeaders.get("x-locale"));
  const t = getDictionary(locale);

  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t.pages.notFoundTitle}</h1>
      <p className="mt-2 max-w-md text-[13px] leading-6 text-muted">{t.pages.notFoundBody}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href={localePath(locale, "/")} className={cn(buttonVariants({ size: "md" }))}>
          {t.pages.notFoundCta}
        </Link>
        <Link
          href={localePath(locale, "/search")}
          className={cn(buttonVariants({ variant: "outline", size: "md" }))}
        >
          {t.common.search}
        </Link>
      </div>
    </div>
  );
}
