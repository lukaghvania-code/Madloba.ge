import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminOverview,
  getClicksByChannel,
  getDailyViews,
  getTopListings,
  getTopSellers,
} from "@/lib/data/analytics";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);

  const overview = getAdminOverview();
  const daily = getDailyViews(21);
  const channels = getClicksByChannel();
  const topListings = getTopListings(10);
  const topSellers = getTopSellers(10);
  const maxDaily = Math.max(1, ...daily.map((row) => row.count));
  const totalChannel = channels.reduce((sum, row) => sum + row.count, 0) || 1;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.analytics}</h2>
        <p className="text-[12px] text-muted">{t.admin.statsTitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t.admin.totalViews, value: overview.views },
          { label: t.admin.totalClicks, value: overview.clicks },
          { label: t.admin.totalListings, value: overview.listings },
          { label: t.sellerDash.statsInquiries, value: overview.inquiries },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-[11px] text-muted">{card.label}</p>
            <p className="mt-1.5 text-xl font-semibold tabular-nums">{formatNumber(card.value, locale)}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h3 className="text-[14px] font-semibold">{t.admin.statsTitle}</h3>
        {daily.length ? (
          <div className="mt-4 flex h-40 items-end gap-1">
            {daily.map((row) => (
              <div key={row.day} className="group flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-brand/80 group-hover:bg-brand"
                  style={{ height: `${Math.max(3, (row.count / maxDaily) * 100)}%` }}
                  title={`${row.day}: ${row.count}`}
                />
                <span className="text-[8px] text-muted">{row.day.slice(8)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[12px] text-muted">{t.admin.noItems}</p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h3 className="text-[14px] font-semibold">{t.admin.clicksByChannel}</h3>
          <ul className="mt-3 space-y-2">
            {channels.map((row) => (
              <li key={row.channel}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">{row.channel}</span>
                  <span className="tabular-nums">{row.count}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(row.count / totalChannel) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4">
          <h3 className="text-[14px] font-semibold">{t.admin.topSellers}</h3>
          <ul className="mt-2 divide-y divide-line">
            {topSellers.map((seller) => (
              <li key={seller.id} className="flex items-center justify-between gap-2 py-2 text-[12px]">
                <span className="min-w-0 truncate">
                  {seller.business_name}
                </span>
                <span className="shrink-0 tabular-nums text-muted">{seller.clicks}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="text-[14px] font-semibold">{t.admin.topListings}</h3>
        <ul className="mt-2 divide-y divide-line">
          {topListings.map((listing) => (
            <li key={listing.id} className="flex items-center justify-between gap-2 py-2 text-[12px]">
              <Link href={`/${locale}/listing/${listing.slug}`} className="min-w-0 truncate hover:text-brand">
                {listing.title}
              </Link>
              <span className="shrink-0 tabular-nums text-muted">
                {listing.views_count} · {listing.business_name}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
