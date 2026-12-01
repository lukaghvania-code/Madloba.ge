import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Search, Store, MessageCircle } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  return { title: t.pages.howTitle, description: t.pages.howIntro };
}

export default async function HowItWorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);

  const customerSteps = [
    { icon: Search, title: t.home.howStep1Title, body: t.home.howStep1Body },
    { icon: Store, title: t.home.howStep2Title, body: t.home.howStep2Body },
    { icon: MessageCircle, title: t.home.howStep3Title, body: t.home.howStep3Body },
  ];

  const sellerSteps = [
    t.pages.becomeStep1,
    t.pages.becomeStep2,
    t.pages.becomeStep3,
    t.pages.becomeStep4,
    t.pages.becomeStep5,
    t.pages.becomeStep6,
  ];

  return (
    <div className="container max-w-4xl py-10 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.pages.howTitle}</h1>
      <p className="mt-3 max-w-2xl text-[14px] leading-7 text-muted">{t.pages.howIntro}</p>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">{t.pages.howCustomersTitle}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {customerSteps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-line bg-surface p-5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand">
                {index + 1}
              </span>
              <step.icon className="mt-3 h-4 w-4 text-brand" aria-hidden="true" />
              <h3 className="mt-2 text-[14px] font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-[12px] leading-6 text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-[12px] leading-6 text-muted">{t.listing.disclaimer}</p>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t.pages.howSellersTitle}</h2>
        <ol className="mt-5 space-y-2.5">
          {sellerSteps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">
                {index + 1}
              </span>
              <p className="text-[13px] leading-6">{step}</p>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={localePath(locale, "/account/seller")} className={cn(buttonVariants({ size: "md" }))}>
            {t.pages.becomeCta}
          </Link>
          <Link
            href={localePath(locale, "/seller-agreement")}
            className={cn(buttonVariants({ variant: "outline", size: "md" }))}
          >
            {t.legal.sellerAgreement}
          </Link>
        </div>
      </section>

      <section className="mt-12 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
          <h3 className="mt-2 text-[14px] font-semibold">{t.pages.aboutWhatTitle}</h3>
          <p className="mt-1 text-[12px] leading-6 text-muted">{t.pages.aboutWhatBody}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <CheckCircle2 className="h-5 w-5 text-warning" aria-hidden="true" />
          <h3 className="mt-2 text-[14px] font-semibold">{t.pages.aboutNotTitle}</h3>
          <p className="mt-1 text-[12px] leading-6 text-muted">{t.pages.aboutNotBody}</p>
        </div>
      </section>
    </div>
  );
}
