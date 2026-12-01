import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, Package } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { getSellerOrder } from "@/lib/data/commerce";
import { updateSellerOrderAction } from "@/app/actions/orders";
import { SELLER_TRANSITIONS } from "@/lib/commerce";
import { locationLabel } from "@/lib/locations";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const NEXT_LABEL: Record<string, "accept" | "processing" | "ship" | "deliver" | "reject"> = {
  confirmed: "accept",
  processing: "processing",
  shipped: "ship",
  delivered: "deliver",
  cancelled: "reject",
};

export default async function SellerOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const shop = getShop(locale);
  const sp = await searchParams;
  const { seller } = await requireSeller(locale);
  if (!seller) return null;
  const order = getSellerOrder(seller.id, id);
  if (!order) notFound();

  const transitions = SELLER_TRANSITIONS[order.status as keyof typeof SELLER_TRANSITIONS] ?? [];
  const primary = transitions.find((next) => next !== "cancelled");
  const canReject = transitions.includes("cancelled");
  const methodLabel =
    order.payment_method === "cod"
      ? shop.checkout.cod
      : order.payment_method === "bank_transfer"
        ? shop.checkout.bankTransfer
        : shop.checkout.testCard;

  return (
    <div className="space-y-4">
      <Link
        href={localePath(locale, "/dashboard/orders")}
        className="inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {shop.seller.orders}
      </Link>

      {sp.updated === "1" ? (
        <p className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 px-3 py-2.5 text-[12px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> {shop.seller.statusUpdated}
        </p>
      ) : null}
      {sp.error ? (
        <p className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-[12px] text-danger">
          <AlertTriangle className="h-3.5 w-3.5" /> {shop.seller.cannotTransition}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{order.order_number}</h2>
          <p className="text-[12px] text-muted">{formatDate(order.placed_at, locale)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} shop={shop} />
          <Badge tone={order.payment_status === "paid" ? "success" : "warning"}>
            {methodLabel} · {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
          </Badge>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <header className="border-b border-line bg-canvas/60 px-4 py-2.5 text-[12px] font-semibold">
            {shop.seller.orderItems}
          </header>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3 p-3.5">
                <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-canvas">
                  {item.image_id ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/images/${item.image_id}`} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-4 w-4 text-muted" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] font-medium">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {formatPrice(item.unit_price, "GEL", locale)} × {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-[13px] font-semibold tabular-nums">
                  {formatPrice(item.line_total, "GEL", locale)}
                </p>
              </li>
            ))}
          </ul>
          <footer className="space-y-1 border-t border-line px-4 py-2.5 text-[12px] text-muted">
            <div className="flex justify-between">
              <span>{shop.order.subtotal}</span>
              <span>{formatPrice(order.subtotal, "GEL", locale)}</span>
            </div>
            <div className="flex justify-between">
              <span>{shop.order.deliveryFee}</span>
              <span>{order.shipping_fee === 0 ? shop.cart.free : formatPrice(order.shipping_fee, "GEL", locale)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-1 text-[14px] font-semibold text-ink">
              <span>{shop.order.total}</span>
              <span className="tabular-nums">{formatPrice(order.total, "GEL", locale)}</span>
            </div>
          </footer>
        </section>

        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.seller.buyerInfo}</h3>
            <p className="mt-1.5 text-[12px]">{order.contact_name}</p>
            <p className="text-[11px] leading-4 text-muted">
              {order.contact_phone}
              <br />
              {order.contact_email}
            </p>
            {order.delivery_method === "delivery" && order.shipping_line1 ? (
              <p className="mt-2 flex items-start gap-1.5 border-t border-line pt-2 text-[11px] leading-4 text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {order.shipping_line1}
                  {order.shipping_line2 ? `, ${order.shipping_line2}` : ""}
                  <br />
                  {locationLabel(order.shipping_region, order.shipping_city, locale)}
                </span>
              </p>
            ) : (
              <p className="mt-2 border-t border-line pt-2 text-[11px] text-muted">{shop.checkout.pickup}</p>
            )}
            {order.buyer_note ? (
              <p className="mt-2 rounded-lg bg-canvas px-2 py-1.5 text-[11px] leading-4 text-muted">{order.buyer_note}</p>
            ) : null}
          </div>

          {transitions.length ? (
            <div className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="text-[13px] font-semibold">{shop.seller.updateStatus}</h3>
              {order.status === "pending" ? (
                <p className="mt-0.5 text-[11px] text-muted">{shop.seller.acceptHint}</p>
              ) : null}
              {primary ? (
                <form action={updateSellerOrderAction} className="mt-3 space-y-2">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="seller_order_id" value={order.id} />
                  <input type="hidden" name="next" value={primary} />
                  <input
                    name="note"
                    maxLength={500}
                    placeholder={shop.seller.sellerNotePlaceholder}
                    className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[12px] outline-none focus:border-brand/40"
                  />
                  <Button type="submit" size="sm">
                    {NEXT_LABEL[primary] === "accept"
                      ? shop.order.accept
                      : NEXT_LABEL[primary] === "processing"
                        ? shop.order.processing
                        : NEXT_LABEL[primary] === "ship"
                          ? shop.order.ship
                          : shop.order.deliver}
                  </Button>
                </form>
              ) : null}

              {canReject ? (
                <form action={updateSellerOrderAction} className="mt-3 space-y-2 border-t border-line pt-3">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="seller_order_id" value={order.id} />
                  <input type="hidden" name="next" value="cancelled" />
                  <label className="text-[11px] font-medium text-muted" htmlFor="reject-note">
                    {shop.order.rejectReason}
                  </label>
                  <input
                    id="reject-note"
                    name="note"
                    required
                    maxLength={500}
                    placeholder={shop.order.rejectPlaceholder}
                    className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[12px] outline-none focus:border-danger/40"
                  />
                  <Button type="submit" size="sm" variant="danger">
                    {shop.order.reject}
                  </Button>
                </form>
              ) : null}
            </div>
          ) : (
            <p className="rounded-2xl border border-line bg-surface p-4 text-[12px] text-muted">{shop.seller.statusUpdated}</p>
          )}

          {order.cancel_reason ? (
            <p className="rounded-xl bg-danger/10 px-3 py-2 text-[11px] text-danger">
              {shop.order.rejectReason}: {order.cancel_reason}
            </p>
          ) : null}

          <div className="rounded-2xl border border-line bg-surface p-4">
            <h3 className="text-[13px] font-semibold">{shop.order.timeline}</h3>
            <ol className="mt-2 space-y-2.5">
              {order.events.map((event) => (
                <li key={event.id} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <p className="text-[12px] font-medium">
                      {(shop.status as Record<string, string>)[event.type] ?? event.type}
                    </p>
                    <p className="text-[11px] text-muted">{relativeTime(event.created_at, locale)}</p>
                    {event.message ? <p className="text-[11px] text-muted">{event.message}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
