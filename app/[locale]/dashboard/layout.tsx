import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Store, User } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import {
  getSellerCommerceStats,
  unreadNotificationCount,
} from "@/lib/data/commerce";
import { Badge } from "@/components/ui/badge";
import { DashboardNav } from "@/components/dashboard-nav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const { user, seller } = await requireSeller(locale);
  if (!seller) redirect(localePath(locale, user.role === "admin" ? "/admin" : "/account/seller"));

  const stats = getSellerCommerceStats(seller.id);
  const unread = unreadNotificationCount(user.id);
  const approvalLabel =
    ({
      approved: shop.seller.approvalApproved,
      pending: shop.seller.approvalPending,
      rejected: shop.seller.approvalRejectedBadge,
    } as Record<string, string>)[seller.approval_status] ?? seller.approval_status;

  const items = [
    { key: "overview" as const, href: localePath(locale, "/dashboard"), label: shop.seller.overview },
    {
      key: "orders" as const,
      href: localePath(locale, "/dashboard/orders"),
      label: shop.seller.orders,
      badge: stats.pending || undefined,
    },
    { key: "listings" as const, href: localePath(locale, "/dashboard/listings"), label: shop.seller.products },
    { key: "new" as const, href: localePath(locale, "/dashboard/listings/new"), label: shop.seller.addProduct },
    { key: "analytics" as const, href: localePath(locale, "/dashboard/analytics"), label: shop.seller.statistics },
    {
      key: "notifications" as const,
      href: localePath(locale, "/dashboard/notifications"),
      label: shop.seller.notifications,
      badge: unread || undefined,
    },
    { key: "profile" as const, href: localePath(locale, "/dashboard/profile"), label: shop.seller.settings },
  ];

  return (
    <div className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl border border-line bg-surface">
            {seller.logo_image_id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/images/${seller.logo_image_id}`} alt="" className="h-full w-full object-cover" />
            ) : (
              <Store className="h-5 w-5 text-brand" aria-hidden="true" />
            )}
          </span>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{shop.seller.dashboard}</p>
            <h1 className="text-xl font-semibold tracking-tight">{seller.business_name}</h1>
          </div>
          <Badge
            tone={
              seller.approval_status === "approved"
                ? "success"
                : seller.approval_status === "pending"
                  ? "warning"
                  : "danger"
            }
          >
            {approvalLabel}
          </Badge>
        </div>
        <Link
          href={localePath(locale, "/account")}
          className="flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium transition hover:border-brand/30 hover:text-brand"
        >
          <User className="h-3 w-3" />
          {shop.account.title}
        </Link>
      </div>

      {seller.approval_status === "pending" ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-[12px] leading-5 text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {shop.seller.awaitingApproval}
        </p>
      ) : seller.approval_status === "rejected" ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-[12px] leading-5 text-danger">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {shop.seller.approvalRejected}
        </p>
      ) : null}

      {seller.status === "suspended" ? (
        <p className="mt-4 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-[12px] text-danger">
          {shop.seller.suspended}
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[228px_1fr]">
        <DashboardNav items={items} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
