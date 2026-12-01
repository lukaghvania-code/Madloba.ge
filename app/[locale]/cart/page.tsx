import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { getCart } from "@/lib/data/commerce";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/commerce";
import { removeCartItemAction, updateCartItemAction } from "@/app/actions/cart";
import { buttonVariants } from "@/components/ui/button";
import { formatPrice, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  const cart = await getCart("delivery");

  if (!cart.count) {
    return (
      <div className="container py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-line bg-surface p-10 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">{shop.cart.empty}</h1>
          <p className="mt-1.5 text-[13px] text-muted">{shop.cart.emptyHint}</p>
          {cart.unavailable.length ? (
            <p className="mt-4 rounded-xl bg-warning/10 px-3 py-2 text-[12px] text-warning">
              {shop.cart.outOfStock}
            </p>
          ) : null}
          <Link
            href={localePath(locale, "/search")}
            className={cn(buttonVariants({ variant: "primary" }), "mt-5")}
          >
            {shop.cart.startShopping}
          </Link>
        </div>
      </div>
    );
  }

  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);

  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{shop.cart.title}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {shop.cart.subtitle.replace("{count}", String(cart.groups.length))}
          </p>
        </div>
        <Link href={localePath(locale, "/search")} className="text-[12px] font-medium text-brand hover:underline">
          {shop.cart.continue}
        </Link>
      </div>

      {cart.unavailable.length ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning/10 px-3.5 py-2.5 text-[12px] text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p>{shop.cart.outOfStock}</p>
            <ul className="mt-1 list-disc pl-4">
              {cart.unavailable.map((line) => (
                <li key={line.id}>{line.title}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {cart.groups.map((group) => (
            <section key={group.seller_id} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <header className="flex items-center justify-between gap-3 border-b border-line bg-canvas/60 px-4 py-2.5">
                <p className="text-[12px] text-muted">
                  {shop.cart.sellerGroup.replace("{seller}", group.business_name)}
                </p>
                <span className="text-[11px] text-muted">
                  {group.lines.length} {group.lines.length === 1 ? shop.common.item : shop.common.items}
                </span>
              </header>
              <ul className="divide-y divide-line">
                {group.lines.map((line) => {
                  const lineTotal = (line.price ?? 0) * line.quantity;
                  return (
                    <li key={line.id} className="flex gap-3 p-3.5 sm:gap-4">
                      <Link
                        href={`/${locale}/listing/${line.slug}`}
                        className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-canvas sm:h-24 sm:w-24"
                      >
                        {line.image_id ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/api/images/${line.image_id}`} alt={line.title} className="h-full w-full object-cover" />
                        ) : null}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={`/${locale}/listing/${line.slug}`} className="line-clamp-2 text-[13px] font-medium hover:text-brand sm:text-[14px]">
                          {line.title}
                        </Link>
                        <p className="mt-0.5 text-[12px] text-muted">
                          {formatPrice(line.price, line.currency, locale) ?? t.common.priceOnRequest}
                          {line.quantity > 1 ? ` · ${shop.common.each}` : ""}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                          <div className="flex h-8 items-center rounded-full border border-line">
                            <form action={updateCartItemAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="item_id" value={line.id} />
                              <button
                                type="submit"
                                name="delta"
                                value="-1"
                                className="grid h-8 w-8 place-items-center rounded-l-full hover:bg-brand-soft"
                                aria-label="-1"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                            </form>
                            <span className="w-8 text-center text-[12px] tabular-nums">{line.quantity}</span>
                            <form action={updateCartItemAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="item_id" value={line.id} />
                              <button
                                type="submit"
                                name="delta"
                                value="1"
                                disabled={line.quantity >= Math.min(20, line.stock_quantity)}
                                className="grid h-8 w-8 place-items-center rounded-r-full hover:bg-brand-soft disabled:opacity-40"
                                aria-label="+1"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </form>
                          </div>
                          <form action={removeCartItemAction}>
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="item_id" value={line.id} />
                            <button
                              type="submit"
                              className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-muted hover:bg-danger/10 hover:text-danger"
                            >
                              <Trash2 className="h-3 w-3" /> {shop.cart.remove}
                            </button>
                          </form>
                          <p className="ml-auto text-[13px] font-semibold tabular-nums">
                            {formatPrice(lineTotal, line.currency, locale)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-[11px] text-muted">
                <span>
                  {shop.cart.shipping}:{" "}
                  {group.shipping_fee === 0 ? (
                    <span className="font-medium text-success">{shop.cart.free}</span>
                  ) : (
                    formatPrice(group.shipping_fee, "GEL", locale)
                  )}
                </span>
                <span className="font-medium text-ink">{formatPrice(group.subtotal, "GEL", locale)}</span>
              </footer>
            </section>
          ))}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-40">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-[14px] font-semibold">{shop.checkout.summaryTitle}</h2>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">{shop.cart.subtotal}</dt>
                <dd className="tabular-nums">{formatPrice(cart.subtotal, "GEL", locale)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">{shop.cart.shipping}</dt>
                <dd className="tabular-nums">
                  {cart.shipping_total === 0 ? (
                    <span className="font-medium text-success">{shop.cart.free}</span>
                  ) : (
                    formatPrice(cart.shipping_total, "GEL", locale)
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-[15px] font-semibold">
                <dt>{shop.cart.total}</dt>
                <dd className="tabular-nums">{formatPrice(cart.total, "GEL", locale)}</dd>
              </div>
            </dl>

            {freeShippingRemaining > 0 ? (
              <p className="mt-3 rounded-lg bg-accent-soft px-2.5 py-2 text-[11px] leading-4 text-accent">
                {shop.cart.freeShippingHint.replace("{amount}", String(Math.ceil(freeShippingRemaining)))}
              </p>
            ) : null}

            <Link
              href={localePath(locale, "/checkout")}
              className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-4 w-full")}
            >
              {shop.cart.checkout}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-2 text-center text-[11px] leading-4 text-muted">{shop.cart.loginHint}</p>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-4 text-[11px] leading-5 text-muted">
            {shop.footer.disclaimer}
          </div>
        </aside>
      </div>
    </div>
  );
}
