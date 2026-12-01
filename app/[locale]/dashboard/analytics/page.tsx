import type { Metadata } from "next";
import Link from "next/link";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getSellerCommerceStats, getSellerProductPerformance } from "@/lib/data/commerce";
import { formatNumber, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;

  const stats = getSellerCommerceStats(seller.id);
  const products = getSellerProductPerformance(seller.id, 20);
  const maxUnits = Math.max(1, ...products.map((product) => product.units));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{shop.seller.statistics}</h2>
        <p className="text-[12px] text-muted">{shop.seller.payoutNote}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: shop.seller.revenue, value: formatPrice(stats.revenue, "GEL", locale) },
          { label: shop.seller.monthSales, value: formatPrice(stats.last30, "GEL", locale) },
          { label: shop.seller.ordersCount, value: formatNumber(stats.orders, locale) },
          { label: shop.seller.unitsSold, value: formatNumber(stats.units, locale) },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-[11px] text-muted">{card.label}</p>
            <p className="mt-1.5 text-xl font-semibold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="text-[14px] font-semibold">{shop.seller.productPerformance}</h3>
        {products.length ? (
          <ul className="mt-3 space-y-3">
            {products.map((product) => (
              <li key={product.id}>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <Link href={`/${locale}/dashboard/listings/${product.id}`} className="min-w-0 truncate hover:text-brand">
                    {product.title}
                  </Link>
                  <span className="shrink-0 tabular-nums text-muted">
                    {product.units} {shop.seller.units} · {formatPrice(product.revenue, "GEL", locale)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, (product.units / maxUnits) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[12px] text-muted">{shop.seller.noProducts}</p>
        )}
      </section>

      <p className="text-[11px] text-muted">
        {shop.seller.stock}: {stats.published} {shop.seller.published} · {stats.pendingProducts} {shop.seller.inReview} ·{" "}
        {stats.lowStock + stats.outOfStock} {shop.seller.lowStock}
      </p>
      <Link href={localePath(locale, "/dashboard/listings")} className="text-[12px] font-medium text-brand hover:underline">
        {shop.seller.products}
      </Link>
    </div>
  );
}
