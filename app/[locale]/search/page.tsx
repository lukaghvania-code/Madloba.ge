import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import {
  getBrandFacets,
  getCategoryTree,
  getFavoriteIds,
  searchListings,
  type ListingQuery,
} from "@/lib/data/catalog";
import { getCurrentUser } from "@/lib/auth";
import { FiltersPanel } from "@/components/filters-panel";
import { ListingCard } from "@/components/listing-card";
import { Pagination } from "@/components/pagination";
import { SortMenu } from "@/components/sort-menu";
import { buttonVariants } from "@/components/ui/button";
import { formatNumber, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string) {
  const value = params[key];
  return typeof value === "string" ? value : undefined;
}

function toNumber(value?: string) {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  return {
    title: t.search.title,
    description: t.search.subtitle,
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${locale}/search`,
      languages: { ka: "/ka/search", en: "/en/search", ru: "/ru/search" },
    },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Params>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const sp = await searchParams;
  const user = await getCurrentUser();

  const values = {
    q: one(sp, "q"),
    category: one(sp, "category"),
    region: one(sp, "region"),
    brand: one(sp, "brand"),
    min: one(sp, "min"),
    max: one(sp, "max"),
    availability: one(sp, "availability"),
    condition: one(sp, "condition"),
    inStock: one(sp, "inStock"),
    sort: one(sp, "sort"),
    featured: one(sp, "featured"),
    deals: one(sp, "deals"),
  };
  const page = Math.max(1, Number(one(sp, "page") ?? 1) || 1);

  const query: ListingQuery = {
    q: values.q,
    categorySlug: values.category,
    region: values.region,
    brand: values.brand,
    minPrice: toNumber(values.min),
    maxPrice: toNumber(values.max),
    availability: values.availability,
    condition: values.condition,
    inStockOnly: values.inStock === "1",
    featuredOnly: values.featured === "1",
    sort: (values.sort as ListingQuery["sort"]) ?? "relevance",
    page,
    perPage: 24,
  };

  const result = searchListings(locale, query);
  const categories = getCategoryTree(locale);
  const brands = getBrandFacets(24).map((facet) => facet.brand);
  const favorites = user ? getFavoriteIds(user.id) : new Set<string>();

  const baseParams = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value && key !== "sort") baseParams.set(key, value);
  }
  const hrefWith = (extra: Record<string, string | undefined>) => {
    const next = new URLSearchParams(baseParams);
    for (const [key, value] of Object.entries(extra)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    return `${localePath(locale, "/search")}${qs ? `?${qs}` : ""}`;
  };

  const heading = values.q
    ? t.search.showingFor.replace("{query}", values.q)
    : values.deals === "1"
      ? shop.nav.deals
      : values.category
        ? (categories.find((category) => category.slug === values.category)?.name ??
          categories.flatMap((category) => category.children).find((child) => child.slug === values.category)?.name ??
          shop.nav.shop)
        : shop.nav.shop;

  return (
    <div className="container py-7 sm:py-9">
      <nav className="flex items-center gap-1 text-[11px] text-muted" aria-label="Breadcrumb">
        <Link href={localePath(locale, "/")} className="hover:text-brand">
          {shop.product.breadcrumb}
        </Link>
        <span>/</span>
        <span className="text-ink">{heading}</span>
      </nav>
      <div className="mt-2 max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h1>
        <p className="mt-1.5 text-[13px] text-muted">{t.search.subtitle}</p>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[276px_1fr]">
        <FiltersPanel
          action={localePath(locale, "/search")}
          locale={locale}
          t={t}
          categories={categories}
          values={values}
          brands={brands}
          clearHref={localePath(locale, "/search")}
          showCategory
        />

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-muted">
              <span className="font-medium text-ink">{formatNumber(result.total, locale)}</span> {t.common.results}
            </p>
            <SortMenu current={values.sort ?? "relevance"} hrefFor={(sort) => hrefWith({ sort })} t={t} />
          </div>

          {result.items.length ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {result.items.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    locale={locale}
                    t={t}
                    authenticated={Boolean(user)}
                    isFavorite={favorites.has(listing.id)}
                  />
                ))}
              </div>
              <Pagination
                page={result.page}
                pages={result.pages}
                hrefFor={(p) => hrefWith({ page: String(p) })}
                t={t}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-canvas text-muted">
                <SearchX className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{t.search.noResultsTitle}</h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">{t.search.noResultsBody}</p>
              <Link
                href={localePath(locale, "/search")}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-5")}
              >
                {t.search.clearAll}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
