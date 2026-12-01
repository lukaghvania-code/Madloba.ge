import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Clock,
  Eye,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import {
  getFavoriteIds,
  getListingAttributes,
  getListingBySlug,
  getListingImages,
  getSellerOtherListings,
  getSimilarListings,
  pickLocalized,
} from "@/lib/data/catalog";
import { getCurrentUser, getSellerForUser } from "@/lib/auth";
import { getSetting } from "@/lib/data/settings";
import { locationLabel, regionName } from "@/lib/locations";
import { formatDate, formatNumber, formatPrice, cn } from "@/lib/utils";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from "@/lib/commerce";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "@/components/verification-badge";
import { Gallery } from "@/components/gallery";
import { ListingCard } from "@/components/listing-card";
import { ProductPurchase } from "@/components/product-purchase";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { ReportForm } from "@/components/report-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = normalizeLocale(rawLocale);
  const listing = getListingBySlug(locale, slug);
  if (!listing) return { title: "Not found" };
  const content = pickLocalized(listing, locale);
  const image = listing.image_id ? `/api/images/${listing.image_id}` : undefined;
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    title: content.title,
    description: content.description.slice(0, 155),
    alternates: {
      canonical: `${base}/${locale}/listing/${slug}`,
      languages: {
        ka: `/ka/listing/${slug}`,
        en: `/en/listing/${slug}`,
        ru: `/ru/listing/${slug}`,
      },
    },
    robots: listing.status === "published" ? undefined : { index: false, follow: false },
    openGraph: {
      title: content.title,
      description: content.description.slice(0, 155),
      type: "website",
      images: image ? [image] : undefined,
    },
  };
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  const locale = normalizeLocale(rawLocale);
  const t = getDictionary(locale);
  const shop = getShop(locale);

  const listing = getListingBySlug(locale, slug);
  if (!listing) notFound();

  const user = await getCurrentUser();
  const seller = user ? getSellerForUser(user.id) : null;
  const isOwner = Boolean(seller && seller.id === listing.seller_id);
  const isAdmin = user?.role === "admin";
  if (listing.status !== "published" || (listing.seller_approval_status !== "approved" && !isOwner && !isAdmin)) {
    notFound();
  }

  const content = pickLocalized(listing, locale);
  const images = getListingImages(listing.id).map((image) => image.image_id);
  const attributes = getListingAttributes(listing.id);
  const similar = getSimilarListings(locale, listing, 4);
  const more = getSellerOtherListings(locale, listing.seller_id, listing.id, 4);
  const favorites = user ? getFavoriteIds(user.id) : new Set<string>();
  const location = locationLabel(listing.region, listing.city, locale);
  const sellerLocation = locationLabel(listing.seller_region, listing.seller_city, locale);
  const price = formatPrice(listing.price, listing.currency, locale);
  const comparePrice =
    listing.compare_at_price && listing.price !== null && listing.compare_at_price > listing.price
      ? formatPrice(listing.compare_at_price, listing.currency, locale)
      : null;
  const discount =
    comparePrice && listing.price && listing.compare_at_price
      ? Math.round(((listing.compare_at_price - listing.price) / listing.compare_at_price) * 100)
      : 0;
  const soldOut = listing.stock_quantity <= 0;
  const demoMode = getSetting("demo_mode") === "1";

  const labels = {
    quantity: shop.product.quantity,
    add: shop.product.addToCart,
    adding: shop.product.adding,
    added: shop.product.added,
    viewCart: shop.product.viewCart,
    buyNow: shop.product.buyNow,
    outOfStock: shop.product.outOfStock,
  };

  return (
    <div className="container py-6 pb-24 sm:py-8 lg:pb-10">

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[12px] text-muted">
        <Link href={localePath(locale, "/")} className="hover:text-brand">
          {shop.product.breadcrumb}
        </Link>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        <Link href={localePath(locale, `/c/${listing.category_slug}`)} className="hover:text-brand">
          {listing.category_name}
        </Link>
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
        <span className="line-clamp-1 text-ink">{content.title}</span>
      </nav>

      {listing.status !== "published" ? (
        <div className="mt-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-[12px] text-warning">
          {(t.status as Record<string, string>)[listing.status] ?? listing.status}
          {listing.moderation_note ? ` — ${listing.moderation_note}` : ""}
        </div>
      ) : null}

      <div className="mt-4 grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
        <article>
          <Gallery
            images={images}
            alt={content.title}
            demoLabel={listing.is_demo ? shop.product.demo : undefined}
          />

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {listing.is_featured ? (
              <Badge tone="dark">{t.admin.featured}</Badge>
            ) : null}
            <Badge tone="brand">{(t.types as Record<string, string>)[listing.listing_type] ?? listing.listing_type}</Badge>
            <Badge tone={soldOut ? "danger" : "success"}>
              {soldOut ? shop.product.outOfStock : shop.product.inStock}
            </Badge>
            {listing.verification_status === "verified" ? (
              <VerificationBadge status="verified" label={shop.product.verifiedSeller} />
            ) : null}
          </div>

          <h1 className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-[32px]">
            {content.title}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted">
            {location ? (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {location}
              </span>
            ) : null}
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(listing.published_at ?? listing.created_at, locale)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {formatNumber(listing.views_count, locale)}
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-3xl font-semibold tracking-tight">
                {price ?? <span className="text-base font-medium text-muted">{t.common.priceOnRequest}</span>}
              </p>
              {comparePrice ? (
                <span className="text-[15px] text-muted line-through">{comparePrice}</span>
              ) : null}
              {discount > 0 ? (
                <span className="badge-discount">{shop.product.discount.replace("{percent}", String(discount))}</span>
              ) : null}
            </div>
            <p className={cn("mt-1 text-[12px]", soldOut ? "text-danger" : "text-success")}>
              {soldOut
                ? shop.product.outOfStock
                : listing.stock_quantity <= 5
                  ? shop.product.lowStock.replace("{count}", String(listing.stock_quantity))
                  : shop.product.stockCount.replace("{count}", String(listing.stock_quantity))}
            </p>

            <div className="mt-4 border-t border-line pt-4">
              <ProductPurchase
                listingId={listing.id}
                locale={locale}
                price={listing.price}
                currency={listing.currency}
                stock={listing.stock_quantity}
                labels={labels}
              />
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                {shop.product.onlyPlatform}
              </p>
            </div>
          </div>

          <section className="mt-7">
            <h2 className="text-[15px] font-semibold">{shop.product.description}</h2>
            <div className="mt-2.5 whitespace-pre-line text-[14px] leading-7 text-muted">{content.description}</div>
          </section>

          <section className="mt-7 rounded-2xl border border-line bg-surface p-4">
            <h2 className="flex items-center gap-2 text-[14px] font-semibold">
              <Truck className="h-4 w-4 text-brand" aria-hidden="true" />
              {shop.product.deliveryTitle}
            </h2>
            <p className="mt-1.5 text-[13px] leading-6 text-muted">{shop.product.deliveryBody}</p>
            <p className="mt-1.5 text-[12px] text-muted">
              {shop.product.deliveryFree.replace("{amount}", String(FREE_SHIPPING_THRESHOLD))} ·{" "}
              {formatPrice(STANDARD_SHIPPING_FEE, "GEL", locale)}
            </p>
          </section>

          {attributes.length || listing.brand || listing.item_condition || listing.sku ? (
            <section className="mt-7">
              <h2 className="text-[15px] font-semibold">{shop.product.specifications}</h2>
              <dl className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {listing.brand ? (
                  <div className="grid grid-cols-[1fr_1.2fr] gap-3 px-4 py-2.5 text-[13px]">
                    <dt className="text-muted">{t.listing.brand}</dt>
                    <dd className="font-medium text-ink">{listing.brand}</dd>
                  </div>
                ) : null}
                {listing.sku ? (
                  <div className="grid grid-cols-[1fr_1.2fr] gap-3 px-4 py-2.5 text-[13px]">
                    <dt className="text-muted">SKU</dt>
                    <dd className="font-medium text-ink">{listing.sku}</dd>
                  </div>
                ) : null}
                {listing.item_condition ? (
                  <div className="grid grid-cols-[1fr_1.2fr] gap-3 px-4 py-2.5 text-[13px]">
                    <dt className="text-muted">{t.listing.condition}</dt>
                    <dd className="font-medium text-ink">
                      {(t.conditions as Record<string, string>)[listing.item_condition] ?? listing.item_condition}
                    </dd>
                  </div>
                ) : null}
                {attributes.map((attribute) => (
                  <div key={attribute.id} className="grid grid-cols-[1fr_1.2fr] gap-3 px-4 py-2.5 text-[13px]">
                    <dt className="text-muted">{attribute.name}</dt>
                    <dd className="font-medium text-ink">{attribute.value}</dd>
                  </div>
                ))}
                {listing.region ? (
                  <div className="grid grid-cols-[1fr_1.2fr] gap-3 px-4 py-2.5 text-[13px]">
                    <dt className="text-muted">{t.common.location}</dt>
                    <dd className="font-medium text-ink">{regionName(listing.region, locale)}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          <section className="mt-7 rounded-2xl border border-line bg-canvas p-4">
            <p className="text-[12px] leading-6 text-muted">{shop.product.sellerNote}</p>
          </section>

          <div className="mt-4">
            <ReportForm listingId={listing.id} locale={locale} t={t} />
          </div>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-40">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <h2 className="text-[14px] font-semibold">{shop.product.sellerTitle}</h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-canvas">
                {listing.seller_logo_id ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/images/${listing.seller_logo_id}`} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Store className="h-5 w-5 text-brand" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold">{listing.business_name}</p>
                <p className="truncate text-[11px] text-muted">
                  {(t.sellerTypes as Record<string, string>)[listing.seller_type]} · {sellerLocation}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <VerificationBadge
                status={listing.verification_status}
                label={listing.verification_status === "verified" ? shop.product.verifiedSeller : shop.product.notVerified}
              />
              <p className="text-[11px] text-muted">
                {shop.product.sellerSince.replace("{date}", formatDate(listing.seller_created_at, locale))}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-brand/20 bg-brand-soft/70 p-4">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-brand">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {t.listing.safetyTitle}
            </h2>
            <ul className="mt-2 space-y-2 text-[12px] leading-5 text-brand/90">
              <li>{shop.product.onlyPlatform}</li>
              <li>{shop.product.deliveryBody}</li>
              <li>{shop.product.sellerNote}</li>
            </ul>
          </div>
        </aside>
      </div>

      {similar.length ? (
        <section className="mt-12">
          <h2 className="section-title">{shop.product.related}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {similar.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                locale={locale}
                t={t}
                authenticated={Boolean(user)}
                isFavorite={favorites.has(item.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {more.length ? (
        <section className="mt-12">
          <h2 className="section-title">{t.listing.moreFromSeller}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {more.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                locale={locale}
                t={t}
                authenticated={Boolean(user)}
                isFavorite={favorites.has(item.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {demoMode && listing.is_demo ? (
        <p className="mt-8 rounded-xl bg-canvas px-4 py-3 text-[11px] leading-5 text-muted">{shop.home.demoNotice}</p>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{price ?? t.common.priceOnRequest}</p>
            <p className="truncate text-[11px] text-muted">{listing.business_name}</p>
          </div>
          <div className="w-40 shrink-0">
            <AddToCartButton
              listingId={listing.id}
              locale={locale}
              quantity={1}
              size="sm"
              disabled={listing.stock_quantity <= 0}
              disabledLabel={labels.outOfStock}
              labels={labels}
            />
          </div>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: content.title,
            description: content.description.slice(0, 400),
            image: images.map((id) => `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/images/${id}`),
            brand: listing.brand ?? undefined,
            sku: listing.sku ?? undefined,
            offers: listing.price
              ? {
                  "@type": "Offer",
                  price: listing.price,
                  priceCurrency: listing.currency,
                  availability: soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
                  url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/${locale}/listing/${listing.slug}`,
                  seller: { "@type": "Organization", name: listing.business_name },
                }
              : undefined,
          }),
        }}
      />
    </div>
  );
}
