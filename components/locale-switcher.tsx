"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Check, Globe } from "lucide-react";
import { localeNames, locales, swapLocale, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({
  current,
  className,
  variant = "compact",
}: {
  current: Locale;
  className?: string;
  variant?: "compact" | "list";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: Locale) {
    if (next === current) return;
    document.cookie = `bz_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.push(swapLocale(pathname, next)));
  }

  if (variant === "list") {
    return (
      <div className={cn("flex flex-col gap-1", className)}>
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => change(locale)}
            disabled={pending}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2 text-sm transition",
              locale === current ? "bg-brand-soft text-brand" : "hover:bg-canvas",
            )}
          >
            <span>{localeNames[locale]}</span>
            {locale === current ? <Check className="h-4 w-4" /> : null}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Globe className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => change(locale)}
          disabled={pending}
          aria-current={locale === current ? "true" : undefined}
          className={cn(
            "rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide transition",
            locale === current
              ? "bg-brand text-white"
              : "text-muted hover:text-brand",
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
