import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Package } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { getOrderDetail } from "@/lib/data/commerce";
import { updatePaymentAction } from "@/app/actions/orders";
import { locationLabel } from "@/lib/locations";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  await requireAdmin(locale);
  const order = getOrderDetail(id, { admin: true });
  if (!order) notFound();

  return (
    <div className="space-y-4">
      <Link href={localePath(locale, "/admin/orders")} className="inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> {shop.admin.orders}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{order.order_number}</h2>
          <p className="text-[12px] text-muted">
            {formatDate(order.placed_at, locale)} · {order.buyer_name} · {order.buyer_email}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} shop={shop} />
          <Badge tone={order.payment_status === "paid" ? "success" : "warning"}>
            {shop.order.payment}: {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
          </Badge>
          {order.is_demo ? <Badge tone="warning">{shop.order.demoOrder}</Badge> : null}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          {order.seller_orders.map((group, index) => (
            <section key={group.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <header className="flex items-center justify-between gap-2 border-b border-line bg-canvas/60 px-4 py-2.5">
                <p className="text-[12px] font-semibold">
                  {shop.order.sellerGroupTitle.replace("{index}", String(index + 1))} · {group.business_name}
                </p>
                <OrderStatusBadge status={group.status} shop={shop} />
              </header>
              <ul className="divide-y divide-line">
                {group.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 p-3 text-[12px]">
                    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-canvas">
                      {item.image_id ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/images/${item.image_id}`} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Package className="h-3.5 w-3.5 text-muted" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    <span className="shrink-0 text-muted">×{item.quantity}</span>
                    <span className="w-20 shrink-0 text-right tabular-nums">{formatPrice(item.line_total, order.currency, locale)}</span>
                  </li>
                ))}
              </ul>
              <footer className="flex flex-wrap justify-between gap-2 border-t border-line px-4 py-2 text-[11px] text-muted">
                <span>
                  {shop.order.subtotal}: {formatPrice(group.subtotal, order.currency, locale)} · {shop.order.deliveryFee}:{" "}
                  {group.shipping_fee === 0 ? shop.cart.free : formatPrice(group.shipping_fee, order.currency, locale)}
                </span>
                <span className="font-semibold text-ink">{formatPrice(group.total, order.currency, locale)}</span>
              </footer>
            </section>
          ))}

          <section className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.order.timeline}</h3>
            <ol className="mt-2 space-y-2">
              {order.events.map((event) => (
                <li key={event.id} className="text-[12px]">
                  <span className="font-medium">{(shop.status as Record<string, string>)[event.type] ?? event.type}</span>
                  <span className="text-muted">
                    {" "}
                    · {event.actor_role} · {relativeTime(event.created_at, locale)}
                  </span>
                  {event.message ? <p className="text-[11px] text-muted">{event.message}</p> : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.checkout.summaryTitle}</h3>
            <dl className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between">
                <dt className="text-muted">{shop.order.subtotal}</dt>
                <dd>{formatPrice(order.subtotal, order.currency, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{shop.order.deliveryFee}</dt>
                <dd>{order.shipping_total === 0 ? shop.cart.free : formatPrice(order.shipping_total, order.currency, locale)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-1.5 text-[14px] font-semibold">
                <dt>{shop.order.total}</dt>
                <dd>{formatPrice(order.total, order.currency, locale)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.order.delivery}</h3>
            <p className="mt-1.5 text-[12px]">{order.contact_name} · {order.contact_phone}</p>
            <p className="text-[11px] leading-4 text-muted">{order.contact_email}</p>
            {order.shipping_line1 ? (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-4 text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {order.shipping_line1}
                  {order.shipping_line2 ? `, ${order.shipping_line2}` : ""}
                  <br />
                  {locationLabel(order.shipping_region, order.shipping_city, locale)}
                </span>
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-muted">{shop.checkout.pickup}</p>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.admin.transactions}</h3>
            <ul className="mt-2 space-y-2">
              {order.payments.map((payment) => (
                <li key={payment.id} className="rounded-xl bg-canvas p-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{payment.method}</span>
                    <Badge tone={payment.status === "succeeded" ? "success" : payment.status === "refunded" ? "neutral" : "warning"}>
                      {payment.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-muted">
                    {formatPrice(payment.amount, order.currency, locale)} · {payment.provider}
                    {payment.is_test ? ` · ${shop.admin.testPayment}` : ""}
                  </p>
                  <div className="mt-1.5 flex gap-1.5">
                    {payment.status !== "succeeded" ? (
                      <form action={updatePaymentAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="payment_id" value={payment.id} />
                        <input type="hidden" name="status" value="succeeded" />
                        <button className="rounded-full bg-success/15 px-2 py-0.5 text-success">{shop.admin.markPaid}</button>
                      </form>
                    ) : null}
                    {payment.status !== "refunded" ? (
                      <form action={updatePaymentAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="payment_id" value={payment.id} />
                        <input type="hidden" name="status" value="refunded" />
                        <button className="rounded-full bg-canvas px-2 py-0.5 text-muted ring-1 ring-line">{shop.admin.markRefunded}</button>
                      </form>
                    ) : null}
                  </div>
                </li>
              ))}
              {order.payments.length === 0 ? <li className="text-[11px] text-muted">{shop.admin.noPayments}</li> : null}
            </ul>
          </div>

          <p className="rounded-2xl bg-canvas p-4 text-[11px] leading-5 text-muted">
            {shop.admin.platformNote} {t.listing.disclaimer}
          </p>
        </aside>
      </div>
    </div>
  );
}
