import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Globe2, HandshakeIcon, HeartHandshake, ShieldCheck, Store } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { getAdminOverview } from "@/lib/data/analytics";
import { getCategoryTree } from "@/lib/data/catalog";
import { REGIONS } from "@/lib/locations";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatNumber } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  return { title: t.pages.aboutTitle, description: t.pages.aboutIntro };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const stats = getAdminOverview();
  const categoryCount = getCategoryTree(locale).length;

  const facts = [
    { label: t.home.statsSellers, value: stats.sellers },
    { label: t.home.statsListings, value: stats.published },
    { label: t.home.statsCategories, value: categoryCount },
    { label: t.home.statsRegions, value: REGIONS.length },
  ];

  const values = [
    { icon: Compass, title: t.home.trustTitle, body: t.pages.aboutWhatBody },
    { icon: ShieldCheck, title: t.seller.verificationInfo.split(".")[0], body: t.seller.verificationInfo },
    { icon: Globe2, title: t.footer.language, body: t.meta.description },
    { icon: HeartHandshake, title: t.pages.aboutMissionTitle, body: t.pages.aboutMissionBody },
  ];

  return (
    <div className="pb-4">
      <section className="border-b border-line bg-canvas">
        <div className="container py-14 sm:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">{t.meta.siteName}</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {t.pages.aboutTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-8 text-muted">{t.pages.aboutIntro}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href={localePath(locale, "/search")} className={cn(buttonVariants({ size: "md" }))}>
              {t.home.heroCtaBrowse} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={localePath(locale, "/account/seller")}
              className={cn(buttonVariants({ variant: "outline", size: "md" }))}
            >
              <Store className="h-4 w-4" /> {t.nav.becomeSeller}
            </Link>
          </div>
        </div>
      </section>

      <section className="container -mt-8">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-card lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="bg-surface px-5 py-6 text-center">
              <dt className="text-[11px] uppercase tracking-wide text-muted">{fact.label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatNumber(fact.value, locale)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container mt-14 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <HandshakeIcon className="h-6 w-6 text-brand" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold">{t.pages.aboutWhatTitle}</h2>
          <p className="mt-2 text-[14px] leading-7 text-muted">{t.pages.aboutWhatBody}</p>
        </div>
        <div className="rounded-3xl border border-line bg-brand-soft p-6 sm:p-8">
          <ShieldCheck className="h-6 w-6 text-brand" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold">{t.pages.aboutNotTitle}</h2>
          <p className="mt-2 text-[14px] leading-7 text-ink/80">{t.pages.aboutNotBody}</p>
        </div>
      </section>

      <section className="container mt-14">
        <h2 className="text-xl font-semibold tracking-tight">{t.pages.aboutFactsTitle}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value) => (
            <div key={value.title} className="rounded-2xl border border-line bg-surface p-5">
              <value.icon className="h-5 w-5 text-brand" aria-hidden="true" />
              <h3 className="mt-3 text-[14px] font-semibold">{value.title}</h3>
              <p className="mt-1.5 text-[12px] leading-6 text-muted">{value.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container mt-14">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-ink px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-xl font-semibold">{t.home.sellerCtaTitle}</h2>
            <p className="mt-1.5 max-w-lg text-[13px] leading-6 text-white/70">{t.home.sellerCtaBody}</p>
          </div>
          <Link
            href={localePath(locale, "/account/seller")}
            className={cn(buttonVariants({ variant: "accent", size: "md" }), "shrink-0")}
          >
            {t.home.sellerCtaButton} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
