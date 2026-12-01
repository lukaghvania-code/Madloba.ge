import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  RefreshCw,
  Truck,
} from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { getDictionary } from "@/lib/i18n";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/auth";
import { canBuyerCancel, getOrderDetail } from "@/lib/data/commerce";
import { bankTransferDetails } from "@/lib/payments";
import { cancelOrderAction } from "@/app/actions/orders";
import { reorderAction } from "@/app/actions/checkout";
import { OrderStatusBadge } from "@/components/order-status";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { locationLabel } from "@/lib/locations";
import { formatDate, formatPrice, relativeTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function BuyerOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = normalizeLocale(rawLocale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  const sp = await searchParams;
  const user = await requireUser(locale, `/${locale}/account?tab=orders`);
  const order = getOrderDetail(id, { buyerId: user.id });
  if (!order) notFound();

  const cancellable = canBuyerCancel(order.id, user.id);
  const methodLabel =
    order.payment_method === "cod"
      ? shop.checkout.cod
      : order.payment_method === "bank_transfer"
        ? shop.checkout.bankTransfer
        : shop.checkout.testCard;
  const bank = bankTransferDetails();

  return (
    <div className="container py-8 sm:py-10">
      <Link
        href={`${localePath(locale, "/account")}?tab=orders`}
        className="inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {shop.account.orders}
      </Link>

      {sp.placed === "1" ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-success/25 bg-success/10 px-4 py-3 text-[12px] text-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{shop.order.orderPlaced}</p>
            <p className="mt-0.5 leading-5 opacity-90">{shop.order.orderPlacedHint}</p>
          </div>
        </div>
      ) : null}
      {sp.cancelled === "1" ? (
        <p className="mt-4 rounded-2xl border border-line bg-surface px-4 py-3 text-[12px] text-muted">
          {shop.order.cancelled}
        </p>
      ) : null}
      {sp.error ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-[12px] text-danger">
          <AlertTriangle className="h-4 w-4" /> {shop.order.cancelNotAllowed}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
            {shop.order.title.replace("{number}", order.order_number)}
            {order.is_demo ? <Badge tone="warning">{shop.order.demoOrder}</Badge> : null}
          </h1>
          <p className="mt-1 text-[12px] text-muted">
            {shop.order.placedOn.replace("{date}", formatDate(order.placed_at, locale))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} shop={shop} />
          <Badge tone={order.payment_status === "paid" ? "success" : order.payment_status === "refunded" ? "neutral" : "warning"}>
            {shop.order.payment}: {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
          </Badge>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          {order.seller_orders.map((group, index) => (
            <section key={group.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/60 px-4 py-2.5">
                <div>
                  <p className="text-[12px] font-semibold">
                    {shop.order.sellerGroupTitle.replace("{index}", String(index + 1))} · {group.business_name}
                  </p>
                  <p className="text-[11px] text-muted">{shop.order.sellerGroup}</p>
                </div>
                <OrderStatusBadge status={group.status} shop={shop} />
              </header>
              <ul className="divide-y divide-line">
                {group.items.map((item) => (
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
                        {formatPrice(item.unit_price, order.currency, locale)} × {item.quantity}
                      </p>
                    </div>
                    <p className="shrink-0 text-[13px] font-semibold tabular-nums">
                      {formatPrice(item.line_total, order.currency, locale)}
                    </p>
                  </li>
                ))}
              </ul>
              <footer className="space-y-1 border-t border-line px-4 py-2.5 text-[11px] text-muted">
                <div className="flex justify-between">
                  <span>{shop.order.subtotal}</span>
                  <span>{formatPrice(group.subtotal, order.currency, locale)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{shop.order.deliveryFee}</span>
                  <span>{group.shipping_fee === 0 ? shop.cart.free : formatPrice(group.shipping_fee, order.currency, locale)}</span>
                </div>
                {group.cancel_reason ? (
                  <p className="rounded-lg bg-danger/10 px-2 py-1 text-danger">
                    {shop.order.rejectReason}: {group.cancel_reason}
                  </p>
                ) : null}
              </footer>
            </section>
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <form action={reorderAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="order_id" value={order.id} />
              <button type="submit" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                <RefreshCw className="h-3.5 w-3.5" /> {shop.order.reorder}
              </button>
            </form>
          </div>

          {cancellable ? (
            <details className="rounded-2xl border border-line bg-surface p-4">
              <summary className="cursor-pointer list-none text-[13px] font-medium text-danger [&::-webkit-details-marker]:hidden">
                {shop.order.cancel}
              </summary>
              <form action={cancelOrderAction} className="mt-3 space-y-2">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="order_id" value={order.id} />
                <p className="text-[11px] text-muted">{shop.order.cancelConfirm}</p>
                <input
                  name="reason"
                  maxLength={300}
                  placeholder={shop.order.cancelReason}
                  className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-[12px] outline-none focus:border-brand/40"
                />
                <Button type="submit" size="sm" variant="danger">
                  {shop.order.cancel}
                </Button>
              </form>
            </details>
          ) : null}

          <section className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-[14px] font-semibold">{shop.order.timeline}</h2>
            <ol className="mt-3 space-y-3">
              {order.events.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span className="order-timeline-dot">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium">
                      {event.type === "placed"
                        ? shop.checkout.successBanner
                        : (shop.status as Record<string, string>)[event.type] ?? event.type}
                    </p>
                    <p className="text-[11px] text-muted">
                      {relativeTime(event.created_at, locale)} · {event.actor_role}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-[14px] font-semibold">{shop.checkout.summaryTitle}</h2>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div className="flex justify-between">
                <dt className="text-muted">{shop.order.subtotal}</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal, order.currency, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">{shop.order.deliveryFee}</dt>
                <dd className="tabular-nums">
                  {order.shipping_total === 0 ? shop.cart.free : formatPrice(order.shipping_total, order.currency, locale)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[15px] font-semibold">
                <dt>{shop.order.total}</dt>
                <dd className="tabular-nums">{formatPrice(order.total, order.currency, locale)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
              <CreditCard className="h-4 w-4 text-brand" /> {shop.order.paymentInstructions}
            </h2>
            <p className="mt-1.5 text-[12px] text-muted">
              {methodLabel} · {(shop.status as Record<string, string>)[order.payment_status] ?? order.payment_status}
            </p>
            <p className="mt-2 text-[11px] leading-5 text-muted">
              {order.payment_method === "cod"
                ? shop.order.codInstructions
                : order.payment_method === "bank_transfer"
                  ? shop.order.bankInstructions
                  : shop.order.testCardInstructions}
            </p>
            {order.payment_method === "bank_transfer" && bank ? (
              <div className="mt-2 rounded-lg bg-canvas p-2.5 text-[11px] leading-5">
                <p>IBAN: {bank.iban}</p>
                {bank.bank ? <p>{bank.bank}</p> : null}
                {bank.recipient ? <p>{bank.recipient}</p> : null}
                <p className="font-medium">Ref: {order.order_number}</p>
              </div>
            ) : null}
            {order.payment_status === "refunded" ? (
              <p className="mt-2 rounded-lg bg-canvas px-2 py-1 text-[11px] text-muted">{shop.order.refundedNote}</p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
              <Truck className="h-4 w-4 text-brand" /> {shop.order.delivery}
            </h2>
            <p className="mt-1.5 text-[12px] text-muted">
              {order.delivery_method === "pickup" ? shop.checkout.pickup : shop.checkout.delivery}
            </p>
            {order.delivery_method === "delivery" ? (
              <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-5 text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {order.contact_name}
                  <br />
                  {order.shipping_line1}
                  {order.shipping_line2 ? `, ${order.shipping_line2}` : ""}
                  <br />
                  {locationLabel(order.shipping_region, order.shipping_city, locale)}
                  {order.shipping_postal ? `, ${order.shipping_postal}` : ""}
                </span>
              </p>
            ) : null}
            <p className="mt-2 border-t border-line pt-2 text-[12px] text-muted">
              {order.contact_phone}
              <br />
              {order.contact_email}
            </p>
            {order.buyer_note ? (
              <p className="mt-2 rounded-lg bg-canvas px-2 py-1.5 text-[11px] text-muted">{order.buyer_note}</p>
            ) : null}
          </div>

          <p className="rounded-2xl bg-canvas p-4 text-[11px] leading-5 text-muted">{shop.footer.disclaimer}</p>
          <p className="px-1 text-[11px] text-muted">{t.listing.disclaimer}</p>
        </aside>
      </div>
    </div>
  );
}
