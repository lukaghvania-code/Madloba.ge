import Link from "next/link";
import { MapPin, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FavoriteButton } from "@/components/favorite-button";
import { VerificationBadge } from "@/components/verification-badge";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { locationLabel } from "@/lib/locations";
import { formatPrice, cn } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import type { Locale } from "@/lib/i18n/config";
import type { ListingCard as ListingCardType } from "@/lib/data/catalog";

export function ListingCard({
  listing,
  locale,
  t,
  isFavorite = false,
  authenticated = false,
  className,
  compact = false,
}: {
  listing: ListingCardType;
  locale: Locale;
  t: ReturnType<typeof getDictionary>;
  isFavorite?: boolean;
  authenticated?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const shop = getShop(locale);
  const price = formatPrice(listing.price, listing.currency, locale);
  const comparePrice =
    listing.compare_at_price && listing.price !== null && listing.compare_at_price > listing.price
      ? formatPrice(listing.compare_at_price, listing.currency, locale)
      : null;
  const discount =
    comparePrice && listing.price
      ? Math.round(((listing.compare_at_price! - listing.price) / listing.compare_at_price!) * 100)
      : 0;
  const location = locationLabel(listing.region, listing.city, locale);
  const soldOut = listing.stock_quantity <= 0 || listing.availability === "out_of_stock";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative">
        <Link href={`/${locale}/listing/${listing.slug}`} className="block">
          <div className="relative aspect-[4/3] overflow-hidden bg-canvas">
            {listing.image_id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/images/${listing.image_id}`}
                alt={listing.title}
                loading="lazy"
                decoding="async"
                className={cn(
                  "h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]",
                  soldOut && "opacity-60",
                )}
              />
            ) : (
              <div className="grid h-full place-items-center text-[13px] text-muted">
                {shop.product.outOfStock}
              </div>
            )}
            {soldOut ? (
              <span className="absolute inset-0 grid place-items-center bg-ink/35">
                <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-semibold text-ink">
                  {shop.product.outOfStock}
                </span>
              </span>
            ) : null}
          </div>
        </Link>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
          <div className="flex flex-wrap gap-1.5">
            {discount > 0 ? (
              <span className="badge-discount shadow-sm">
                {shop.product.discount.replace("{percent}", String(discount))}
              </span>
            ) : null}
            {listing.is_featured ? (
              <Badge tone="dark" className="gap-1 bg-ink/85 backdrop-blur">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {t.admin.featured}
              </Badge>
            ) : null}
            {listing.is_demo ? (
              <Badge tone="warning" className="bg-surface/90 backdrop-blur">
                {t.common.demoContent}
              </Badge>
            ) : null}
          </div>
          <div className="pointer-events-auto">
            <FavoriteButton
              listingId={listing.id}
              initialSaved={isFavorite}
              authenticated={authenticated}
              locale={locale}
              label={isFavorite ? t.common.unfavorite : t.common.favorite}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="truncate">{listing.category_name}</span>
          {location ? (
            <span className="flex shrink-0 items-center gap-1">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {location}
            </span>
          ) : null}
        </div>

        <h3
          className={cn(
            "text-[15px] font-semibold leading-snug text-ink",
            compact ? "line-clamp-1" : "line-clamp-2",
          )}
        >
          <Link href={`/${locale}/listing/${listing.slug}`} className="hover:text-brand">
            {listing.title}
          </Link>
        </h3>

        <div className="mt-auto pt-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-[16px] font-semibold text-ink">
              {price ?? <span className="text-[13px] font-medium text-muted">{t.common.priceOnRequest}</span>}
            </p>
            {comparePrice ? (
              <span className="text-[12px] text-muted line-through">{comparePrice}</span>
            ) : null}
          </div>
          <p className={cn("mt-0.5 text-[11px]", soldOut ? "text-danger" : "text-success")}>
            {soldOut
              ? shop.product.outOfStock
              : listing.stock_quantity <= 5
                ? shop.product.lowStock.replace("{count}", String(listing.stock_quantity))
                : shop.product.inStock}
          </p>
        </div>

        <AddToCartButton
          listingId={listing.id}
          locale={locale}
          disabled={soldOut}
          disabledLabel={shop.product.outOfStock}
          labels={{
            add: shop.product.addToCart,
            adding: shop.product.adding,
            added: shop.product.added,
            viewCart: shop.product.viewCart,
          }}
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="truncate text-[11px] text-muted" title={listing.business_name}>
            {listing.business_name}
          </span>
          {listing.verification_status === "verified" ? (
            <VerificationBadge status="verified" label={shop.product.verifiedSeller} />
          ) : null}
        </div>
      </div>
    </article>
  );
}
