import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Banknote, Clock, Package, ShieldCheck, Store, Users } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { getAdminOverview, getRecentAudit } from "@/lib/data/analytics";
import { all, get } from "@/lib/db";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatNumber, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  await requireAdmin(locale);

  const overview = getAdminOverview();
  const audit = getRecentAudit(8);
  const revenue =
    get<{ total: number }>(
      `SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE status NOT IN ('cancelled','refunded')`,
    )?.total ?? 0;
  const orderCount = get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`)?.c ?? 0;
  const pendingOrders =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_orders WHERE status = 'pending'`)?.c ?? 0;
  const pendingSellers =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_profiles WHERE approval_status = 'pending'`)?.c ?? 0;
  const recentOrders = all<{
    id: string;
    order_number: string;
    status: string;
    total: number;
    contact_name: string;
    placed_at: string;
  }>(`SELECT id, order_number, status, total, contact_name, placed_at FROM orders ORDER BY placed_at DESC LIMIT 6`);

  const cards = [
    { label: shop.admin.revenue, value: formatPrice(revenue, "GEL", locale), icon: Banknote },
    { label: shop.admin.orders, value: formatNumber(orderCount, locale), icon: Package },
    { label: t.admin.totalUsers, value: formatNumber(overview.users, locale), icon: Users },
    { label: t.admin.totalSellers, value: formatNumber(overview.sellers, locale), icon: Store },
    { label: t.admin.totalListings, value: formatNumber(overview.listings, locale), icon: ShieldCheck },
  ];

  return (
    <div className="space-y-5">
      <p className="text-[12px] text-muted">{shop.admin.overviewSubtitle}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] leading-4 text-muted">{card.label}</p>
              <card.icon className="h-4 w-4 text-brand/60" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-lg font-semibold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href={localePath(locale, "/admin/orders?status=pending")}
          className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 transition hover:border-brand/30 hover:shadow-card"
        >
          <div>
            <p className="text-[11px] text-muted">{shop.admin.pendingOrders}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{pendingOrders}</p>
          </div>
          <Clock className="h-5 w-5 text-warning" aria-hidden="true" />
        </Link>
        <Link
          href={localePath(locale, "/admin/sellers?approval=pending")}
          className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 transition hover:border-brand/30 hover:shadow-card"
        >
          <div>
            <p className="text-[11px] text-muted">{shop.admin.pendingSellers}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{pendingSellers}</p>
          </div>
          <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
        </Link>
        <Link
          href={localePath(locale, "/admin/moderation")}
          className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 transition hover:border-brand/30 hover:shadow-card"
        >
          <div>
            <p className="text-[11px] text-muted">{t.admin.pendingListings}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{overview.pending}</p>
          </div>
          <AlertTriangle className="h-5 w-5 text-accent" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">{shop.admin.allOrders}</h2>
            <Link href={localePath(locale, "/admin/orders")} className="text-[12px] font-medium text-brand hover:underline">
              {t.common.viewAll}
            </Link>
          </div>
          {recentOrders.length ? (
            <ul className="mt-2 divide-y divide-line">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-2 py-2 text-[12px]">
                  <Link href={`/${locale}/admin/orders/${order.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-brand">
                    {order.order_number}
                  </Link>
                  <OrderStatusBadge status={order.status} shop={shop} />
                  <span className="w-20 shrink-0 text-right tabular-nums">{formatPrice(order.total, "GEL", locale)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[12px] text-muted">{shop.admin.noOrders}</p>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="text-[14px] font-semibold">{t.admin.recentActivity}</h2>
          <ul className="mt-2 divide-y divide-line">
            {audit.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-2 py-2 text-[12px]">
                <span className="min-w-0 truncate">
                  <span className="font-medium">
                    {entry.action === "seller.verified" ? shop.admin.sellerApproved : entry.action}
                  </span>
                  <span className="ml-1 text-muted">{entry.actor_email}</span>
                </span>
                <span className="shrink-0 text-[11px] text-muted">{formatDate(entry.created_at, locale)}</span>
              </li>
            ))}
            {audit.length === 0 ? <li className="py-2 text-[12px] text-muted">{t.admin.noItems}</li> : null}
          </ul>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-4">
        <Badge tone="neutral">{shop.admin.platformNote}</Badge>
        <Link href={localePath(locale, "/admin/payments")} className="ml-auto text-[12px] font-medium text-brand hover:underline">
          {shop.admin.transactions}
        </Link>
      </div>
    </div>
  );
}
