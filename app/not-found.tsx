import Link from "next/link";
import { defaultLocale } from "@/lib/i18n/config";

export default function RootNotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-6 text-center">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found · გვერდი ვერ მოიძებნა</h1>
        <p className="mt-2 text-[13px] text-muted">
          The page you are looking for has moved or never existed.
        </p>
        <Link
          href={`/${defaultLocale}`}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-medium text-white"
        >
          ბაზარი · Bazari
        </Link>
      </div>
    </main>
  );
}
