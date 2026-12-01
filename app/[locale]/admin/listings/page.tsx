import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { listListingsAdmin } from "@/lib/data/admin";
import { toggleFeaturedAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/pagination";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminListingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const sp = await searchParams;
  const one = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : undefined);
  const page = Math.max(1, Number(one("page") ?? 1) || 1);

  const result = listListingsAdmin({ q: one("q"), status: one("status"), page, sellerId: one("seller") });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{t.admin.listings}</h2>
          <p className="text-[12px] text-muted">{result.total} {t.common.listingsCount}</p>
        </div>
        <form method="get" action={localePath(locale, "/admin/listings")} className="flex gap-2">
          <Input name="q" placeholder={t.common.search} defaultValue={one("q") ?? ""} className="h-9 w-44 text-[12px]" />
          <Select name="status" defaultValue={one("status") ?? ""} className="h-9 w-36 text-[12px]">
            <option value="">{t.common.all}</option>
            {["draft", "pending", "published", "rejected", "archived"].map((status) => (
              <option key={status} value={status}>
                {(t.status as Record<string, string>)[status]}
              </option>
            ))}
          </Select>
          <Button type="submit" size="sm" className="h-9">
            {t.common.search}
          </Button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-canvas text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2.5 font-medium">{t.admin.listings}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.seller}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.status}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.price}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.date}</th>
              <th className="px-3 py-2.5 font-medium">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.items.map((listing) => (
              <tr key={listing.id} className="align-middle">
                <td className="max-w-[260px] px-3 py-2.5">
                  <Link href={`/${locale}/listing/${listing.slug}`} className="line-clamp-2 font-medium hover:text-brand">
                    {listing.title}
                  </Link>
                  <span className="text-[10px] text-muted">{listing.category_name}</span>
                </td>
                <td className="px-3 py-2.5">
                  <span>{listing.business_name}</span>
                </td>
                <td className="px-3 py-2.5">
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
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                  {formatPrice(listing.price, listing.currency, locale) ?? "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted">{formatDate(listing.created_at, locale)}</td>
                <td className="px-3 py-2.5">
                  <form action={toggleFeaturedAction} className="inline">
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="listing_id" value={listing.id} />
                    <button
                      type="submit"
                      title={listing.is_featured ? t.admin.removeFeatured : t.admin.makeFeatured}
                      className="flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[11px] hover:border-brand/30 hover:text-brand"
                    >
                      <Star className={`h-3 w-3 ${listing.is_featured ? "fill-accent text-accent" : ""}`} />
                      {listing.is_featured ? t.admin.featured : t.admin.makeFeatured}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-muted">
                  {t.admin.noItems}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Pagination
        page={result.page}
        pages={result.pages}
        t={t}
        hrefFor={(p) => {
          const next = new URLSearchParams();
          if (one("q")) next.set("q", one("q")!);
          if (one("status")) next.set("status", one("status")!);
          if (p > 1) next.set("page", String(p));
          const qs = next.toString();
          return `${localePath(locale, "/admin/listings")}${qs ? `?${qs}` : ""}`;
        }}
      />
    </div>
  );
}
