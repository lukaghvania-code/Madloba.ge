"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === "en" || params?.locale === "ru" ? params.locale : "ka";
  const isEn = locale === "en";
  const isRu = locale === "ru";

  useEffect(() => {
    console.error(error);
  }, [error]);

  const title = isEn ? "Something went wrong" : isRu ? "Что-то пошло не так" : "დაფიქსირდა შეცდომა";
  const body = isEn
    ? "An unexpected error occurred. Please try again."
    : isRu
      ? "Произошла непредвиденная ошибка. Попробуйте ещё раз."
      : "მოხდა მოულოდნელი შეცდომა. სცადე ხელახლა.";
  const retry = isEn ? "Try again" : isRu ? "Повторить" : "ხელახლა ცდა";
  const home = isEn ? "Back to the marketplace" : isRu ? "На главную" : "მთავარ გვერდზე დაბრუნება";

  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-[#fdecea] text-danger">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-md text-[13px] leading-6 text-muted">{body}</p>
      {error.digest ? <p className="mt-1 text-[11px] text-muted">ref: {error.digest}</p> : null}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-medium text-white transition hover:bg-brand-dark"
        >
          <RotateCcw className="h-4 w-4" /> {retry}
        </button>
        <Link
          href={`/${locale}`}
          className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-medium transition hover:bg-brand-soft"
        >
          {home}
        </Link>
      </div>
    </div>
  );
}
