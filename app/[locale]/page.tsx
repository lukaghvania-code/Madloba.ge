import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Gift,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import {
  getCategoryTree,
  getDealListings,
  getFavoriteIds,
  getFeaturedListings,
  getMarketplaceStats,
  getPopularListings,
  getRecentListings,
  getRecommendedListings,
} from "@/lib/data/catalog";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/data/settings";
import { CategoryIcon } from "@/components/icons";
import { ListingCard } from "@/components/listing-card";
import { SectionHeader } from "@/components/section-header";
import { buttonVariants } from "@/components/ui/button";
import { formatNumber, formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: true, follow: true } };

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const user = await getCurrentUser();

  const categories = getCategoryTree(locale);
  const stats = getMarketplaceStats();
  const deals = getDealListings(locale, 4);
  const featured = getFeaturedListings(locale, "product", 8);
  const recent = getRecentListings(locale, 8);
  const popular = getPopularListings(locale, 4);
  const recommended = getRecommendedListings(locale, user?.id ?? null, 4);
  const favorites = user ? getFavoriteIds(user.id) : new Set<string>();
  const demoMode = getSetting("demo_mode") === "1";

  const cardProps = { locale, t, authenticated: Boolean(user) };

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_400px_at_12%_-10%,rgb(var(--brand-soft)),transparent_60%),radial-gradient(700px_360px_at_90%_0%,rgb(var(--accent-soft)),transparent_55%)]"
        />
        <div className="container relative grid gap-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1 text-[12px] font-medium text-brand">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              {shop.home.heroEyebrow}
            </p>
            <h1 className="mt-5 max-w-xl text-balance text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-[46px]">
              {shop.home.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted">{shop.home.heroSubtitle}</p>

            <form
              action={localePath(locale, "/search")}
              className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-surface p-2 shadow-card"
            >
              <Search className="ml-2 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              <input
                name="q"
                type="search"
                placeholder={shop.home.searchPlaceholder}
                aria-label={shop.common.search}
                className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/80"
              />
              <button type="submit" className={cn(buttonVariants({ variant: "primary" }), "shrink-0 px-5")}>
                {shop.home.searchButton}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" /> {shop.home.trustSecure}
              </span>
              <span className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-brand" /> {shop.home.trustDelivery}
              </span>
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-brand" /> {shop.home.trustSupport}
              </span>
            </div>

            <dl className="mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: shop.home.statsProducts, value: stats.listings },
                { label: shop.home.statsSellers, value: stats.sellers },
                { label: shop.home.statsCategories, value: stats.categories },
                { label: shop.home.statsCities, value: stats.regions },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5">
                  <dt className="text-[11px] leading-4 text-muted">{stat.label}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatNumber(stat.value, locale)}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(deals.length ? deals : featured).slice(0, 4).map((listing, index) => (
              <Link
                key={listing.id}
                href={`/${locale}/listing/${listing.slug}`}
                className={cn(
                  "group overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-lift",
                  index === 0 ? "col-span-2 sm:col-span-1" : "",
                )}
              >
                <span className="block aspect-[4/3] overflow-hidden bg-canvas">
                  {listing.image_id ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/images/${listing.image_id}`}
                      alt={listing.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </span>
                <span className="block p-3">
                  <span className="line-clamp-1 text-[12px] font-medium">{listing.title}</span>
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-brand">
                      {formatPrice(listing.price, listing.currency, locale) ?? shop.common.notAvailable}
                    </span>
                    {listing.compare_at_price ? (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        {shop.home.promoLabel}
                      </span>
                    ) : null}
                  </span>
                </span>
              </Link>
            ))}
            {!deals.length && !featured.length ? (
              <div className="col-span-2 grid place-items-center rounded-2xl border border-dashed border-line bg-canvas p-10 text-center">
                <Package className="h-6 w-6 text-muted" />
                <p className="mt-2 text-[12px] text-muted">{shop.home.demoNotice}</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="container space-y-12 py-9 sm:space-y-16 sm:py-12">
        {demoMode ? (
          <div className="flex items-start gap-3 rounded-2xl border border-accent/25 bg-accent-soft/70 p-3.5 text-[12px] leading-6 text-accent">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{shop.home.demoNotice}</p>
          </div>
        ) : null}

        <section>
          <SectionHeader
            title={shop.home.categoriesTitle}
            subtitle={shop.home.categoriesSubtitle}
            href={localePath(locale, "/search")}
            linkLabel={shop.common.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={localePath(locale, `/c/${category.slug}`)}
                className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-card"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                  <CategoryIcon name={category.icon} className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium">{category.name}</span>
                  <span className="block text-[11px] text-muted">
                    {formatNumber(category.count, locale)} {shop.common.items}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {deals.length ? (
          <section>
            <SectionHeader
              title={shop.home.dealsTitle}
              subtitle={shop.home.dealsSubtitle}
              href={localePath(locale, "/search?deals=1")}
              linkLabel={shop.common.viewAll}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {deals.map((listing) => (
                <ListingCard key={listing.id} listing={listing} {...cardProps} isFavorite={favorites.has(listing.id)} />
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <SectionHeader
            title={shop.home.featuredTitle}
            subtitle={shop.home.featuredSubtitle}
            href={localePath(locale, "/search?featured=1")}
            linkLabel={shop.common.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {featured.slice(0, 4).map((listing) => (
              <ListingCard key={listing.id} listing={listing} {...cardProps} isFavorite={favorites.has(listing.id)} />
            ))}
          </div>
        </section>

        <section>
          <SectionHeader
            title={shop.home.newTitle}
            subtitle={shop.home.newSubtitle}
            href={localePath(locale, "/search?sort=newest")}
            linkLabel={shop.common.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {recent.slice(0, 8).map((listing) => (
              <ListingCard key={listing.id} listing={listing} {...cardProps} isFavorite={favorites.has(listing.id)} />
            ))}
          </div>
        </section>

        <section>
          <SectionHeader
            title={shop.home.popularTitle}
            subtitle={shop.home.popularSubtitle}
            href={localePath(locale, "/search?sort=popular")}
            linkLabel={shop.common.viewAll}
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {popular.slice(0, 4).map((listing) => (
              <ListingCard key={listing.id} listing={listing} {...cardProps} isFavorite={favorites.has(listing.id)} />
            ))}
          </div>
        </section>

        {recommended.length ? (
          <section>
            <SectionHeader
              title={shop.home.recommendedTitle}
              subtitle={shop.home.recommendedSubtitle}
              href={localePath(locale, "/search")}
              linkLabel={shop.common.viewAll}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {recommended.slice(0, 4).map((listing) => (
                <ListingCard key={listing.id} listing={listing} {...cardProps} isFavorite={favorites.has(listing.id)} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">{shop.brand.tagline}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{shop.home.howTitle}</h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">{shop.home.howSubtitle}</p>
          </div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Search, title: shop.home.how1Title, body: shop.home.how1Body },
              { icon: Gift, title: shop.home.how2Title, body: shop.home.how2Body },
              { icon: Truck, title: shop.home.how3Title, body: shop.home.how3Body },
            ].map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-line bg-canvas p-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface text-brand shadow-sm">
                  <step.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{index + 1}</p>
                <p className="mt-1 text-[14px] font-semibold">{step.title}</p>
                <p className="mt-1 text-[12px] leading-5 text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative overflow-hidden rounded-3xl bg-brand p-6 text-white sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/30 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">{shop.nav.sell}</p>
              <h2 className="mt-2 text-2xl font-semibold leading-snug sm:text-3xl">{shop.home.sellerTitle}</h2>
              <p className="mt-2 text-[14px] leading-6 text-white/75">{shop.home.sellerBody}</p>
            </div>
            <Link
              href={localePath(locale, "/account/seller")}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 text-[14px] font-semibold text-brand transition hover:bg-white/90"
            >
              {shop.home.sellerCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Bazari",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            potentialAction: {
              "@type": "SearchAction",
              target: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/${locale}/search?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />
    </>
  );
}
