import type { Metadata } from "next";
import Link from "next/link";
import { Package } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/commerce";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { localePath } from "@/lib/i18n/config";
import { formatDate, formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Row = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total: number;
  currency: string;
  placed_at: string;
  contact_name: string;
  is_demo: number;
  seller_count: number;
  unit_count: number;
};

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  await requireAdmin(locale);
  const sp = await searchParams;
  const status = typeof sp.status === "string" && ORDER_STATUSES.includes(sp.status as never) ? sp.status : "all";
  const payment = typeof sp.payment === "string" && PAYMENT_STATUSES.includes(sp.payment as never) ? sp.payment : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";

  const rows = all<Row>(
    `SELECT o.id, o.order_number, o.status, o.payment_status, o.payment_method, o.total, o.currency,
            o.placed_at, o.contact_name, o.is_demo,
            (SELECT COUNT(*) FROM seller_orders so WHERE so.order_id = o.id) AS seller_count,
            (SELECT COALESCE(SUM(quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS unit_count
     FROM orders o
     WHERE (? = 'all' OR o.status = ?) AND (? = 'all' OR o.payment_status = ?)
       AND (? = '' OR o.order_number LIKE ? OR o.contact_name LIKE ?)
     ORDER BY o.placed_at DESC LIMIT 100`,
    status,
    status,
    payment,
    payment,
    q,
    `%${q}%`,
    `%${q}%`,
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{shop.admin.orders}</h2>
        <p className="text-[12px] text-muted">{shop.admin.ordersSubtitle}</p>
      </div>

      <form method="get" action={localePath(locale, "/admin/orders")} className="flex flex-wrap gap-2">
        <Input name="q" placeholder={shop.common.search} defaultValue={q} className="h-9 w-44 text-[12px]" />
        <Select name="status" defaultValue={status} className="h-9 w-36 text-[12px]">
          <option value="all">{shop.admin.filterStatus}: {shop.common.all}</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {(shop.status as Record<string, string>)[value] ?? value}
            </option>
          ))}
        </Select>
        <Select name="payment" defaultValue={payment} className="h-9 w-36 text-[12px]">
          <option value="all">{shop.admin.filterPayment}: {shop.common.all}</option>
          {PAYMENT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {(shop.status as Record<string, string>)[value] ?? value}
            </option>
          ))}
        </Select>
        <Button type="submit" size="sm" className="h-9">
          {shop.common.search}
        </Button>
      </form>

      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((order) => (
            <li key={order.id} className="rounded-2xl border border-line bg-surface p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/${locale}/admin/orders/${order.id}`} className="text-[13px] font-semibold hover:text-brand">
                    {order.order_number}
                  </Link>
                  <p className="text-[11px] text-muted">
                    {order.contact_name} · {formatDate(order.placed_at, locale)} · {order.unit_count} {shop.common.items} ·{" "}
                    {order.seller_count} {shop.common.seller}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} shop={shop} />
                <Badge tone={order.payment_status === "paid" ? "success" : order.payment_status === "refunded" ? "neutral" : "warning"}>
                  {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
                </Badge>
                {order.is_demo ? <Badge tone="warning">{shop.order.demoOrder}</Badge> : null}
                <span className="w-20 shrink-0 text-right text-[13px] font-semibold tabular-nums">
                  {formatPrice(order.total, order.currency, locale)}
                </span>
                <Link
                  href={`/${locale}/admin/orders/${order.id}`}
                  className={cn("rounded-full border border-line px-2.5 py-1 text-[11px] hover:border-brand/30 hover:text-brand")}
                >
                  {shop.seller.viewOrder}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-[13px] text-muted">
          {shop.admin.noOrders}
        </p>
      )}
    </div>
  );
}
