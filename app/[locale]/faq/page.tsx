import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  return { title: t.pages.faqTitle, description: t.pages.faqIntro };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);

  return (
    <div className="container max-w-3xl py-10 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.pages.faqTitle}</h1>
      <p className="mt-3 text-[14px] leading-7 text-muted">{t.pages.faqIntro}</p>

      <div className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {t.faq.map((item) => (
          <details key={item.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-medium">
              {item.q}
              <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-2.5 pr-8 text-[13px] leading-7 text-muted">{item.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-canvas p-5">
        <p className="text-[13px] font-medium">{t.pages.faqStill}</p>
        <Link href={localePath(locale, "/contact")} className="text-[13px] font-semibold text-brand hover:underline">
          {t.pages.faqContact}
        </Link>
      </div>
    </div>
  );
}
