import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getSellerListingsForDashboard } from "@/lib/data/sellers";
import { deleteListingAction } from "@/app/actions/seller";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerListingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;
  const sp = await searchParams;
  const listings = getSellerListingsForDashboard(seller.id);
  const notice =
    sp.created === "1"
      ? shop.seller.productCreated
      : sp.updated === "1"
        ? shop.seller.productUpdated
        : sp.deleted === "1"
          ? shop.seller.productDeleted
          : null;
  const blocked = sp.error === "active_orders";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{shop.seller.products}</h2>
          <p className="text-[12px] text-muted">
            {listings.length} · {shop.seller.productsHint}
          </p>
        </div>
        <Link href={localePath(locale, "/dashboard/listings/new")} className={buttonVariants({ variant: "primary", size: "sm" })}>
          <Plus className="h-3.5 w-3.5" /> {shop.seller.addProduct}
        </Link>
      </div>

      {notice ? (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2.5 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {notice}
        </p>
      ) : null}
      {blocked ? (
        <p className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
          <AlertTriangle className="h-3.5 w-3.5" /> {shop.seller.cannotTransition}
        </p>
      ) : null}

      {listings.length ? (
        <ul className="space-y-2.5">
          {listings.map((listing) => {
            const low = listing.status === "published" && listing.stock_quantity <= 5;
            return (
              <li key={listing.id} className="rounded-2xl border border-line bg-surface p-3.5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-canvas">
                    {listing.image_id ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/images/${listing.image_id}`} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/${locale}/listing/${listing.slug}`} className="truncate text-[14px] font-medium hover:text-brand">
                        {listing.title}
                      </Link>
                      <Badge
                        tone={
                          listing.status === "published"
                            ? "success"
                            : listing.status === "pending"
                              ? "warning"
                              : listing.status === "rejected"
                                ? "danger"
                                : "neutral"
                        }
                      >
                        {(t.status as Record<string, string>)[listing.status] ?? listing.status}
                      </Badge>
                      {listing.stock_quantity === 0 ? (
                        <Badge tone="danger">{shop.seller.outOfStock}</Badge>
                      ) : low ? (
                        <Badge tone="warning">{shop.seller.lowStock}</Badge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {listing.category_name} · {formatPrice(listing.price, listing.currency, locale)}
                      {listing.compare_at_price ? (
                        <span className="ml-1 line-through">{formatPrice(listing.compare_at_price, listing.currency, locale)}</span>
                      ) : null}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                      <span>
                        {shop.seller.stock}: <strong className="text-ink">{listing.stock_quantity}</strong>
                      </span>
                      {listing.sku ? <span>SKU: {listing.sku}</span> : null}
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" /> {listing.views_count}
                      </span>
                    </div>
                    {listing.status === "rejected" && listing.moderation_note ? (
                      <p className="mt-1.5 rounded-lg bg-danger/10 px-2 py-1 text-[11px] text-danger">
                        {listing.moderation_note}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={localePath(locale, `/dashboard/listings/${listing.id}`)}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 px-2.5")}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{shop.common.edit}</span>
                    </Link>
                    <details className="relative">
                      <summary
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "sm" }),
                          "h-8 cursor-pointer list-none px-2.5 text-danger [&::-webkit-details-marker]:hidden",
                        )}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </summary>
                      <div className="absolute right-0 z-10 mt-1 w-52 rounded-xl border border-line bg-surface p-2 shadow-lift">
                        <p className="px-1 pb-1.5 text-[11px] text-muted">{shop.seller.deleteConfirm}</p>
                        <form action={deleteListingAction}>
                          <input type="hidden" name="locale" value={locale} />
                          <input type="hidden" name="listing_id" value={listing.id} />
                          <button type="submit" className={cn(buttonVariants({ variant: "danger", size: "sm" }), "w-full")}>
                            {shop.common.delete}
                          </button>
                        </form>
                      </div>
                    </details>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-sm font-medium">{shop.seller.noProducts}</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] text-muted">{shop.seller.productsHint}</p>
          <Link
            href={localePath(locale, "/dashboard/listings/new")}
            className={cn(buttonVariants({ variant: "primary", size: "sm" }), "mt-4")}
          >
            {shop.seller.createProduct}
          </Link>
        </div>
      )}
    </div>
  );
}
