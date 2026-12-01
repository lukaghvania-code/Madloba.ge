import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, Package, ShoppingBag, TriangleAlert } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import {
  getSellerCommerceStats,
  getSellerOrders,
  getSellerProductPerformance,
} from "@/lib/data/commerce";
import { OrderStatusBadge } from "@/components/order-status";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatNumber, formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;

  const stats = getSellerCommerceStats(seller.id);
  const orders = getSellerOrders(seller.id, undefined, 5);
  const products = getSellerProductPerformance(seller.id, 6);
  const lowStock = products.filter((product) => product.status === "published" && product.stock_quantity <= 5);

  const cards = [
    { label: shop.seller.revenue, value: formatPrice(stats.revenue, "GEL", locale), hint: `${formatPrice(stats.last30, "GEL", locale)} · ${shop.seller.monthSales}`, icon: Banknote },
    { label: shop.seller.ordersCount, value: formatNumber(stats.orders, locale), hint: `${stats.pending} ${shop.seller.pendingOrders}`, icon: ShoppingBag },
    { label: shop.seller.unitsSold, value: formatNumber(stats.units, locale), hint: `${stats.published} ${shop.seller.published}`, icon: Package },
    { label: shop.seller.lowStock, value: formatNumber(stats.lowStock + stats.outOfStock, locale), hint: `${stats.outOfStock} ${shop.seller.outOfStock}`, icon: TriangleAlert },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] leading-4 text-muted">{card.label}</p>
              <card.icon className="h-4 w-4 text-brand/70" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-xl font-semibold tabular-nums">{card.value}</p>
            <p className="mt-0.5 text-[11px] text-muted">{card.hint}</p>
          </div>
        ))}
      </div>

      {stats.published === 0 ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand/15 bg-brand-soft p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[14px] font-semibold text-brand">{shop.seller.productsHint}</p>
            <p className="mt-1 text-[12px] text-brand/80">{shop.seller.payoutNote}</p>
          </div>
          <Link href={localePath(locale, "/dashboard/listings/new")} className={buttonVariants({ variant: "primary", size: "sm" })}>
            {shop.seller.addProduct}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">{shop.seller.recentOrders}</h2>
            <Link href={localePath(locale, "/dashboard/orders")} className="text-[12px] font-medium text-brand hover:underline">
              {shop.common.viewAll}
            </Link>
          </div>
          {orders.length ? (
            <ul className="mt-3 divide-y divide-line">
              {orders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/${locale}/dashboard/orders/${order.id}`} className="text-[13px] font-medium hover:text-brand">
                      {order.order_number}
                    </Link>
                    <p className="text-[11px] text-muted">
                      {order.contact_name} · {formatDate(order.placed_at, locale)} · {order.unit_count}{" "}
                      {shop.seller.units}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} shop={shop} />
                  <span className="text-[13px] font-semibold tabular-nums">
                    {formatPrice(order.total, "GEL", locale)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-line p-6 text-center">
              <p className="text-[12px] font-medium">{shop.seller.noOrders}</p>
              <p className="mt-1 text-[11px] text-muted">{shop.seller.noOrdersHint}</p>
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-[14px] font-semibold">{shop.seller.productPerformance}</h2>
            {products.length ? (
              <ul className="mt-2 divide-y divide-line">
                {products.map((product) => (
                  <li key={product.id} className="flex items-center gap-2 py-2 text-[12px]">
                    <Link href={`/${locale}/dashboard/listings/${product.id}`} className="min-w-0 flex-1 truncate hover:text-brand">
                      {product.title}
                    </Link>
                    <span className="shrink-0 text-muted">
                      {product.units} {shop.seller.units}
                    </span>
                    <span className="w-16 shrink-0 text-right font-medium tabular-nums">
                      {formatPrice(product.revenue, "GEL", locale)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[12px] text-muted">{shop.seller.noProducts}</p>
            )}
          </div>

          {lowStock.length ? (
            <div className="rounded-2xl border border-warning/25 bg-warning/10 p-4">
              <h2 className="text-[14px] font-semibold text-warning">{shop.seller.lowStock}</h2>
              <ul className="mt-2 space-y-1.5">
                {lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <Link href={`/${locale}/dashboard/listings/${product.id}`} className="min-w-0 truncate hover:underline">
                      {product.title}
                    </Link>
                    <span className="shrink-0 tabular-nums">
                      {product.stock_quantity} {shop.common.items}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-2xl border border-line bg-surface p-4 text-[11px] leading-5 text-muted">
            {shop.seller.payoutNote}
          </div>
        </section>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={localePath(locale, "/dashboard/orders")} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          {shop.seller.orders}
        </Link>
        <Link href={localePath(locale, "/dashboard/listings")} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          {shop.seller.products}
        </Link>
        <Link href={localePath(locale, "/dashboard/analytics")} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          {shop.seller.statistics}
        </Link>
      </div>
    </div>
  );
}
