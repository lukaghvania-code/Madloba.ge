import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, SearchX } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import {
  getCategoryBySlug,
  getCategoryTranslations,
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
import { CategoryIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { formatNumber, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = normalizeLocale(rawLocale);
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Not found" };
  const translations = getCategoryTranslations(category.id);
  const name = translations.find((tr) => tr.locale === locale)?.name ?? slug;
  return {
    title: name,
    description: `${name} — ${getDictionary(locale).search.subtitle}`,
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${locale}/c/${slug}`,
      languages: { ka: `/ka/c/${slug}`, en: `/en/c/${slug}`, ru: `/ru/c/${slug}` },
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = normalizeLocale(rawLocale);
  const t = getDictionary(locale);
  const sp = await searchParams;
  const category = getCategoryBySlug(slug);
  if (!category || category.is_active !== 1) notFound();

  const user = await getCurrentUser();
  const tree = getCategoryTree(locale);
  const node = tree.find((c) => c.slug === slug) ?? tree.flatMap((c) => c.children).find((c) => c.slug === slug);
  if (!node) notFound();

  const parent = tree.find((c) => c.children.some((child) => child.slug === slug));

  const one = (key: string) => {
    const value = sp[key];
    return typeof value === "string" ? value : undefined;
  };
  const page = Math.max(1, Number(one("page") ?? 1) || 1);
  const sort = (one("sort") as ListingQuery["sort"]) ?? "relevance";

  const query: ListingQuery = {
    categorySlug: slug,
    region: one("region"),
    brand: one("brand"),
    inStockOnly: one("inStock") === "1",
    minPrice: one("min") ? Number(one("min")) : undefined,
    maxPrice: one("max") ? Number(one("max")) : undefined,
    availability: one("availability"),
    condition: one("condition"),
    sort,
    page,
    perPage: 24,
  };

  const result = searchListings(locale, query);
  const favorites = user ? getFavoriteIds(user.id) : new Set<string>();

  const hrefWith = (extra: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const key of ["region", "brand", "inStock", "min", "max", "availability", "condition"]) {
      const value = one(key);
      if (value) next.set(key, value);
    }
    const nextSort = extra.sort ?? sort;
    if (nextSort !== "relevance") next.set("sort", nextSort);
    if (extra.page) next.set("page", extra.page);
    const qs = next.toString();
    return `${localePath(locale, `/c/${slug}`)}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="container py-7 sm:py-9">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[12px] text-muted">
        <Link href={localePath(locale, "/")} className="hover:text-brand">
          {t.common.home}
        </Link>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        {parent ? (
          <>
            <Link href={localePath(locale, `/c/${parent.slug}`)} className="hover:text-brand">
              {parent.name}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
          </>
        ) : null}
        <span className="text-ink">{node.name}</span>
      </nav>

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <CategoryIcon name={node.icon} className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{node.name}</h1>
            <p className="mt-1 text-[13px] text-muted">
              {formatNumber(node.count, locale)} {t.common.listingsCount}
            </p>
          </div>
        </div>
        {node.children.length ? (
          <div className="flex flex-wrap gap-2">
            {node.children.map((child) => (
              <Link
                key={child.id}
                href={localePath(locale, `/c/${child.slug}`)}
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] transition hover:border-brand/30 hover:text-brand"
              >
                {child.name}
                <span className="ml-1.5 text-muted">{child.count}</span>
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[276px_1fr]">
        <FiltersPanel
          action={localePath(locale, `/c/${slug}`)}
          locale={locale}
          t={t}
          categories={tree}
          values={{
            region: one("region"),
            brand: one("brand"),
            inStock: one("inStock"),
            min: one("min"),
            max: one("max"),
            availability: one("availability"),
            condition: one("condition"),
            sort,
          }}
          clearHref={localePath(locale, `/c/${slug}`)}
        />

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-muted">
              <span className="font-medium text-ink">{formatNumber(result.total, locale)}</span> {t.common.results}
            </p>
            <SortMenu current={sort} hrefFor={(s) => hrefWith({ sort: s })} t={t} />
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
              <Pagination page={result.page} pages={result.pages} hrefFor={(p) => hrefWith({ page: String(p) })} t={t} />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-canvas text-muted">
                <SearchX className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{t.search.noResultsTitle}</h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">{t.search.noResultsBody}</p>
              <Link href={localePath(locale, "/search")} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-5")}>
                {t.search.searchAll}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
