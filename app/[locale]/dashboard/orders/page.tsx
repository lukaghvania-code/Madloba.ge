import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getSellerOrders } from "@/lib/data/commerce";
import { ORDER_STATUSES } from "@/lib/commerce";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const { seller } = await requireSeller(locale);
  if (!seller) return null;

  const sp = await searchParams;
  const status = typeof sp.status === "string" && ORDER_STATUSES.includes(sp.status as never) ? sp.status : "all";
  const orders = getSellerOrders(seller.id, status, 100);
  const filters = ["all", ...ORDER_STATUSES] as const;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{shop.seller.orders}</h2>
        <p className="text-[12px] text-muted">{shop.seller.orderDetail}</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {filters.map((filter) => (
          <Link
            key={filter}
            href={`${localePath(locale, "/dashboard/orders")}${filter === "all" ? "" : `?status=${filter}`}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition",
              status === filter
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface text-ink/80 hover:border-brand/30 hover:text-brand",
            )}
          >
            {filter === "all" ? shop.common.all : (shop.status as Record<string, string>)[filter] ?? filter}
          </Link>
        ))}
      </div>

      {orders.length ? (
        <ul className="space-y-2.5">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/${locale}/dashboard/orders/${order.id}`} className="text-[14px] font-semibold hover:text-brand">
                      {order.order_number}
                    </Link>
                    <OrderStatusBadge status={order.status} shop={shop} />
                    {order.payment_status !== "paid" ? (
                      <Badge tone="warning">
                        {shop.order.payment}: {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {order.contact_name} · {formatDate(order.placed_at, locale)} · {order.unit_count} {shop.seller.units}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[14px] font-semibold tabular-nums">
                    {formatPrice(order.total, "GEL", locale)}
                  </span>
                  <Link
                    href={`/${locale}/dashboard/orders/${order.id}`}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                  >
                    {shop.seller.viewOrder}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-sm font-medium">{shop.seller.noOrders}</p>
          <p className="mt-1 text-[12px] text-muted">{shop.seller.noOrdersHint}</p>
          <Link
            href={localePath(locale, "/dashboard/listings")}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}
          >
            {shop.seller.products}
          </Link>
        </div>
      )}
    </div>
  );
}
