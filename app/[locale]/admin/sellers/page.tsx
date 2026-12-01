import type { Metadata } from "next";
import { CheckCircle2, ShieldCheck, ShieldX, Store } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { reviewSellerAccountAction, toggleEntityStatusAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { locationLabel } from "@/lib/locations";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Row = {
  id: string;
  user_id: string;
  business_name: string;
  seller_type: string;
  approval_status: string;
  status: string;
  region: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
  owner_name: string;
  owner_email: string;
  owner_status: string;
  listing_count: number;
  order_count: number;
};

export default async function AdminSellersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const t = getDictionary(locale);
  const shop = getShop(locale);
  await requireAdmin(locale);
  const sp = await searchParams;
  const approval = typeof sp.approval === "string" ? sp.approval : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";

  const rows = all<Row>(
    `SELECT s.id, s.user_id, s.business_name, s.seller_type, s.approval_status, s.status,
            s.region, s.city, s.phone, s.created_at,
            u.email AS owner_email, u.full_name AS owner_name, u.status AS owner_status,
            (SELECT COUNT(*) FROM listings l WHERE l.seller_id = s.id) AS listing_count,
            (SELECT COUNT(*) FROM seller_orders so WHERE so.seller_id = s.id) AS order_count
     FROM seller_profiles s JOIN users u ON u.id = s.user_id
     WHERE (? = 'all' OR s.approval_status = ?)
       AND (? = '' OR s.business_name LIKE ? OR u.email LIKE ? OR u.full_name LIKE ?)
     ORDER BY CASE s.approval_status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 2 ELSE 1 END,
              s.created_at DESC
     LIMIT 100`,
    approval,
    approval,
    q,
    `%${q}%`,
    `%${q}%`,
    `%${q}%`,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{shop.admin.sellerApprovalStatus}</h2>
          <p className="text-[12px] text-muted">{shop.admin.pendingSellers}</p>
        </div>
        <form method="get" action={localePath(locale, "/admin/sellers")} className="flex flex-wrap gap-2">
          <Input name="q" placeholder={shop.common.search} defaultValue={q} className="h-9 w-40 text-[12px]" />
          <Select name="approval" defaultValue={approval} className="h-9 w-40 text-[12px]">
            <option value="all">{shop.common.all}</option>
            <option value="pending">{shop.status.pending}</option>
            <option value="approved">{shop.account.sellerApproved}</option>
            <option value="rejected">{shop.account.sellerRejected}</option>
          </Select>
          <Button type="submit" size="sm" className="h-9">
            {shop.common.search}
          </Button>
        </form>
      </div>

      {sp.done ? (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t.admin.confirmed}
        </p>
      ) : null}

      {rows.length ? (
        <ul className="space-y-2.5">
          {rows.map((seller) => (
            <li key={seller.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Store className="h-4 w-4 text-brand" aria-hidden="true" />
                    <p className="text-[14px] font-semibold">{seller.business_name}</p>
                    <Badge
                      tone={
                        seller.approval_status === "approved"
                          ? "success"
                          : seller.approval_status === "pending"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {(shop.status as Record<string, string>)[seller.approval_status] ?? seller.approval_status}
                    </Badge>
                    {seller.status === "suspended" ? <Badge tone="danger">{t.admin.statusSuspended}</Badge> : null}
                    <Badge tone="neutral">{(t.sellerTypes as Record<string, string>)[seller.seller_type] ?? seller.seller_type}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    {seller.owner_name} · {seller.owner_email}
                  </p>
                  <p className="text-[11px] text-muted">
                    {locationLabel(seller.region, seller.city, locale) || "—"} · {seller.phone ?? "—"} ·{" "}
                    {seller.listing_count} {t.admin.listings} · {seller.order_count} {shop.admin.orders} ·{" "}
                    {formatDate(seller.created_at, locale)}
                  </p>
                </div>

                <form action={toggleEntityStatusAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="entity" value="seller" />
                  <input type="hidden" name="id" value={seller.id} />
                  <input type="hidden" name="action" value={seller.status === "active" ? "suspend" : "activate"} />
                  <button
                    type="submit"
                    className="rounded-full border border-line px-2.5 py-1 text-[11px] hover:border-danger/30 hover:text-danger"
                  >
                    {seller.status === "active" ? t.admin.suspend : t.admin.activate}
                  </button>
                </form>
              </div>

              <form action={reviewSellerAccountAction} className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="seller_id" value={seller.id} />
                <Input name="note" placeholder={t.admin.decisionNote} className="h-9 flex-1 text-[12px]" maxLength={500} />
                <div className="flex flex-wrap gap-2">
                  {seller.approval_status !== "approved" ? (
                    <Button type="submit" name="decision" value="approve" size="sm" className="h-9">
                      <ShieldCheck className="h-3.5 w-3.5" /> {shop.admin.approveSeller}
                    </Button>
                  ) : null}
                  {seller.approval_status !== "rejected" ? (
                    <Button type="submit" name="decision" value="reject" size="sm" variant="danger" className="h-9">
                      <ShieldX className="h-3.5 w-3.5" /> {shop.admin.rejectSeller}
                    </Button>
                  ) : null}
                  {seller.approval_status === "rejected" ? (
                    <Button type="submit" name="decision" value="reset" size="sm" variant="outline" className="h-9">
                      {shop.status.pending}
                    </Button>
                  ) : null}
                </div>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-[13px] text-muted">
          {t.admin.noItems}
        </p>
      )}
    </div>
  );
}
