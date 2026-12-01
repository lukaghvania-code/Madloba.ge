import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { updatePaymentAction } from "@/app/actions/orders";
import { PAYMENT_STATUSES } from "@/lib/commerce";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Row = {
  id: string;
  order_id: string;
  order_number: string;
  provider: string;
  method: string;
  status: string;
  amount: number;
  currency: string;
  is_test: number;
  created_at: string;
};

export default async function AdminPaymentsPage({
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
  const status =
    typeof sp.status === "string" && PAYMENT_STATUSES.includes(sp.status as never) ? sp.status : "all";

  const rows = all<Row>(
    `SELECT p.id, p.order_id, p.provider, p.method, p.status, p.amount, p.currency, p.is_test, p.created_at,
            o.order_number
     FROM payments p JOIN orders o ON o.id = p.order_id
     WHERE (? = 'all' OR p.status = ?)
     ORDER BY p.created_at DESC LIMIT 100`,
    status,
    status,
  );
  const methodLabels: Record<string, string> = {
    cod: shop.checkout.cod,
    bank_transfer: shop.checkout.bankTransfer,
    test_card: shop.checkout.testCard,
  };
  const paidTotal = rows
    .filter((row) => row.status === "succeeded")
    .reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{shop.admin.payments}</h2>
        <p className="text-[12px] text-muted">{shop.admin.paymentsSubtitle}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form method="get" action={localePath(locale, "/admin/payments")} className="flex gap-2">
          <Select name="status" defaultValue={status} className="h-9 w-40 text-[12px]">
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
        <p className="ml-auto text-[12px] text-muted">
          {shop.admin.amount}: <strong className="text-ink">{formatPrice(paidTotal, "GEL", locale)}</strong>
        </p>
      </div>

      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((payment) => (
            <li key={payment.id} className="rounded-2xl border border-line bg-surface p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/${locale}/admin/orders/${payment.order_id}`} className="text-[13px] font-semibold hover:text-brand">
                    {payment.order_number}
                  </Link>
                  <p className="text-[11px] text-muted">
                    {formatDate(payment.created_at, locale)} · {methodLabels[payment.method] ?? payment.method} · {payment.provider}
                  </p>
                </div>
                {payment.is_test ? <Badge tone="warning">{shop.admin.testPayment}</Badge> : null}
                <Badge
                  tone={
                    payment.status === "succeeded" ? "success" : payment.status === "refunded" ? "neutral" : payment.status === "failed" ? "danger" : "warning"
                  }
                >
                  {(shop.status as Record<string, string>)[payment.status] ?? payment.status}
                </Badge>
                <span className="w-20 shrink-0 text-right text-[13px] font-semibold tabular-nums">
                  {formatPrice(payment.amount, payment.currency, locale)}
                </span>
                <div className="flex gap-1.5">
                  {payment.status !== "succeeded" && payment.status !== "refunded" ? (
                    <form action={updatePaymentAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="payment_id" value={payment.id} />
                      <input type="hidden" name="status" value="succeeded" />
                      <button className="rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-medium text-success">
                        {shop.admin.markPaid}
                      </button>
                    </form>
                  ) : null}
                  {payment.status !== "refunded" ? (
                    <form action={updatePaymentAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="payment_id" value={payment.id} />
                      <input type="hidden" name="status" value="refunded" />
                      <button className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted hover:text-danger">
                        {shop.admin.markRefunded}
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-[13px] text-muted">
          {shop.admin.noPayments}
        </p>
      )}
    </div>
  );
}
