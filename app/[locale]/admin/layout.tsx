import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { getAdminOverview } from "@/lib/data/analytics";
import { get } from "@/lib/db";
import { SideNav } from "@/components/side-nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  const admin = await requireAdmin(locale);
  const overview = getAdminOverview();
  const pendingSellers =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_profiles WHERE approval_status = 'pending'`)?.c ?? 0;
  const pendingOrders =
    get<{ c: number }>(`SELECT COUNT(*) AS c FROM seller_orders WHERE status = 'pending'`)?.c ?? 0;

  const items = [
    { href: localePath(locale, "/admin"), label: t.admin.overview, exact: true },
    { href: localePath(locale, "/admin/orders"), label: shop.admin.orders, badge: pendingOrders || undefined },
    { href: localePath(locale, "/admin/payments"), label: shop.admin.payments },
    { href: localePath(locale, "/admin/moderation"), label: t.admin.moderation, badge: overview.pending || undefined },
    { href: localePath(locale, "/admin/listings"), label: t.admin.listings },
    {
      href: localePath(locale, "/admin/sellers"),
      label: t.admin.sellers,
      badge: pendingSellers || overview.pendingVerifications || undefined,
    },
    { href: localePath(locale, "/admin/users"), label: t.admin.users },
    { href: localePath(locale, "/admin/reports"), label: t.admin.reports, badge: overview.openReports || undefined },
    { href: localePath(locale, "/admin/categories"), label: t.admin.categories },
    { href: localePath(locale, "/admin/banners"), label: t.admin.banners },
    { href: localePath(locale, "/admin/ads"), label: t.admin.ads },
    { href: localePath(locale, "/admin/settings"), label: t.admin.settings },
    { href: localePath(locale, "/admin/audit"), label: t.admin.auditLog },
  ];

  return (
    <div className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{t.admin.title}</p>
            <h1 className="text-xl font-semibold tracking-tight">{admin.full_name}</h1>
          </div>
        </div>
        <Link href={localePath(locale, "/")} className="text-[12px] font-medium text-brand hover:underline">
          {t.common.back}
        </Link>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[228px_1fr]">
        <SideNav items={items} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
