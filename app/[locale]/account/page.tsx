import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Heart,
  LayoutDashboard,
  MapPin,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Trash2,
  User,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireUser, getSellerForUser } from "@/lib/auth";
import { getFavoriteIds, getFavoriteListings } from "@/lib/data/catalog";
import {
  getBuyerOrders,
  listAddresses,
  listNotifications,
  unreadNotificationCount,
} from "@/lib/data/commerce";
import { notificationText } from "@/lib/notification-text";
import { REGIONS } from "@/lib/locations";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notifications";
import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/addresses";
import { ListingCard } from "@/components/listing-card";
import { OrderStatusBadge } from "@/components/order-status";
import { AddressForm } from "@/components/address-form";
import { ProfileForm, PasswordForm } from "@/components/account-forms";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatPrice, relativeTime, initials, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const TABS = ["overview", "orders", "addresses", "favorites", "notifications", "settings"] as const;
type Tab = (typeof TABS)[number];

const ACTIVE_STATUSES = ["pending", "confirmed", "processing", "shipped"];

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const t = getDictionary(locale);
  const sp = await searchParams;
  const rawTab = typeof sp.tab === "string" ? sp.tab : "overview";
  const tab = (TABS as readonly string[]).includes(rawTab) ? (rawTab as Tab) : "overview";
  const editAddressId = typeof sp.edit === "string" ? sp.edit : null;

  const user = await requireUser(locale, `/${locale}/account`);
  const seller = getSellerForUser(user.id);
  const orders = getBuyerOrders(user.id, 100);
  const favorites = getFavoriteListings(locale, user.id);
  const favoriteIds = getFavoriteIds(user.id);
  const addresses = listAddresses(user.id);
  const notifications = listNotifications(user.id, 40);
  const unread = unreadNotificationCount(user.id);
  const activeOrders = orders.filter((order) => ACTIVE_STATUSES.includes(order.status));
  const editingAddress = editAddressId ? addresses.find((address) => address.id === editAddressId) : null;

  let prefs = { email: true, phone: true };
  try {
    const parsed = JSON.parse(user.contact_prefs) as Partial<typeof prefs>;
    prefs = { email: Boolean(parsed.email), phone: Boolean(parsed.phone) };
  } catch {
    /* defaults */
  }

  const nav = [
    { key: "overview" as const, label: shop.account.overview, icon: LayoutDashboard },
    { key: "orders" as const, label: shop.account.orders, icon: Package, count: orders.length },
    { key: "addresses" as const, label: shop.account.addresses, icon: MapPin, count: addresses.length },
    { key: "favorites" as const, label: shop.account.favorites, icon: Heart, count: favorites.length },
    { key: "notifications" as const, label: shop.account.notifications, icon: Bell, count: unread || undefined },
    { key: "settings" as const, label: shop.account.settings, icon: Settings },
  ];

  const regionOptions = REGIONS.map((region) => ({
    slug: region.slug,
    name: region.names[locale],
    cities: region.cities.map((city) => ({ slug: city.slug, name: city.names[locale] })),
  }));

  const addressLabels = {
    title: editingAddress ? shop.account.editAddress : shop.account.addAddress,
    label: shop.checkout.addressLabel,
    recipient: shop.checkout.recipient,
    phone: shop.checkout.phone,
    region: shop.checkout.region,
    city: shop.checkout.city,
    line1: shop.checkout.line1,
    line2: shop.checkout.line2,
    postal: shop.checkout.postal,
    default: shop.account.defaultAddress,
    save: shop.common.save,
    saving: shop.common.saving,
    cancel: shop.common.cancel,
  };

  return (
    <div className="container py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-[15px] font-semibold text-white">
            {initials(user.full_name)}
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{shop.account.title}</h1>
            <p className="text-[12px] text-muted">
              {user.full_name} · {user.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {seller ? (
            <Link href={localePath(locale, "/dashboard")} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Store className="h-3.5 w-3.5" /> {shop.seller.dashboard}
            </Link>
          ) : (
            <Link href={localePath(locale, "/account/seller")} className={buttonVariants({ variant: "accent", size: "sm" })}>
              {shop.account.sellerCta}
            </Link>
          )}
          {unread > 0 ? (
            <Link
              href={`${localePath(locale, "/account")}?tab=notifications`}
              className="relative grid h-9 w-9 place-items-center rounded-full border border-line text-ink"
              aria-label={shop.account.notifications}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                {unread}
              </span>
            </Link>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[228px_1fr]">
        <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 no-scrollbar lg:flex-col lg:overflow-visible">
          {nav.map((item) => (
            <Link
              key={item.key}
              href={`${localePath(locale, "/account")}?tab=${item.key}`}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] transition lg:w-full",
                tab === item.key ? "bg-brand-soft font-medium text-brand" : "text-ink/80 hover:bg-canvas",
              )}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
              {item.count ? (
                <span className="ml-auto rounded-full bg-canvas px-1.5 text-[10px] tabular-nums text-muted">
                  {item.count}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <section className="min-w-0">
          {tab === "overview" ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  {shop.account.greeting.replace("{name}", user.full_name.split(" ")[0])}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                  {[
                    { label: shop.account.totalOrders, value: orders.length, icon: Package },
                    { label: shop.account.activeOrders, value: activeOrders.length, icon: ShoppingBag },
                    { label: shop.account.savedItems, value: favorites.length, icon: Heart },
                    { label: shop.account.unread, value: unread, icon: Bell },
                  ].map((card) => (
                    <div key={card.label} className="rounded-xl bg-canvas p-3">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[11px] text-muted">{card.label}</p>
                        <card.icon className="h-3.5 w-3.5 text-brand/70" aria-hidden="true" />
                      </div>
                      <p className="mt-1 text-xl font-semibold tabular-nums">{card.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14px] font-semibold">{shop.account.recentOrders}</h2>
                  <Link href={`${localePath(locale, "/account")}?tab=orders`} className="text-[12px] font-medium text-brand hover:underline">
                    {shop.common.viewAll}
                  </Link>
                </div>
                {orders.length ? (
                  <ul className="mt-3 divide-y divide-line">
                    {orders.slice(0, 3).map((order) => (
                      <li key={order.id} className="flex flex-wrap items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <Link href={`/${locale}/account/orders/${order.id}`} className="text-[13px] font-medium hover:text-brand">
                            {order.order_number}
                          </Link>
                          <p className="text-[11px] text-muted">
                            {formatDate(order.placed_at, locale)} · {order.item_count} {shop.common.items}
                          </p>
                        </div>
                        <OrderStatusBadge status={order.status} shop={shop} />
                        <span className="text-[13px] font-semibold tabular-nums">
                          {formatPrice(order.total, order.currency, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[12px] text-muted">{shop.account.noOrders}</p>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[14px] font-semibold">{shop.account.sellerTitle}</h2>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {seller
                        ? seller.approval_status === "approved"
                          ? shop.account.sellerApproved
                          : seller.approval_status === "pending"
                            ? shop.account.sellerPending
                            : shop.account.sellerRejected
                        : shop.account.sellerBody}
                    </p>
                  </div>
                  {seller ? (
                    <Link href={localePath(locale, "/dashboard")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      {shop.account.openSeller} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <Link href={localePath(locale, "/account/seller")} className={buttonVariants({ variant: "primary", size: "sm" })}>
                      {shop.account.sellerCta}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {tab === "orders" ? (
            orders.length ? (
              <ul className="space-y-2.5">
                {orders.map((order) => (
                  <li key={order.id} className="rounded-2xl border border-line bg-surface p-4">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-canvas">
                        {order.image_id ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/api/images/${order.image_id}`} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Package className="h-5 w-5 text-muted" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/${locale}/account/orders/${order.id}`} className="text-[14px] font-semibold hover:text-brand">
                            {order.order_number}
                          </Link>
                          <OrderStatusBadge status={order.status} shop={shop} />
                          {order.is_demo ? <Badge tone="warning">{shop.order.demoOrder}</Badge> : null}
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {formatDate(order.placed_at, locale)} · {order.item_count} {shop.common.items} ·{" "}
                          {order.seller_count} {shop.common.seller}
                        </p>
                        <p className="mt-1 text-[14px] font-semibold tabular-nums">
                          {formatPrice(order.total, order.currency, locale)}
                        </p>
                      </div>
                      <Link
                        href={`/${locale}/account/orders/${order.id}`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
                      >
                        {shop.order.viewOrder}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Package}
                title={shop.account.noOrders}
                body={shop.account.noOrdersHint}
                href={localePath(locale, "/search")}
                label={shop.cart.startShopping}
              />
            )
          ) : null}

          {tab === "addresses" ? (
            <div className="space-y-4">
              {editingAddress ? (
                <AddressForm
                  locale={locale}
                  regions={regionOptions}
                  labels={addressLabels}
                  address={{
                    id: editingAddress.id,
                    label: editingAddress.label,
                    recipient: editingAddress.recipient,
                    phone: editingAddress.phone,
                    region: editingAddress.region,
                    city: editingAddress.city,
                    line1: editingAddress.line1,
                    line2: editingAddress.line2,
                    postal_code: editingAddress.postal_code,
                    is_default: editingAddress.is_default,
                  }}
                />
              ) : (
                <AddressForm locale={locale} regions={regionOptions} labels={addressLabels} />
              )}

              {addresses.length ? (
                <ul className="space-y-2.5">
                  {addresses.map((address) => (
                    <li key={address.id} className="rounded-2xl border border-line bg-surface p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                            {address.label || shop.checkout.addressTitle}
                            {address.is_default ? <Badge tone="brand">{shop.account.defaultAddress}</Badge> : null}
                          </p>
                          <p className="mt-0.5 text-[12px] text-muted">
                            {address.recipient} · {address.phone}
                          </p>
                          <p className="text-[12px] text-muted">
                            {address.line1}
                            {address.line2 ? `, ${address.line2}` : ""}, {address.postal_code ? `${address.postal_code}, ` : ""}
                            {address.city}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`${localePath(locale, "/account")}?tab=addresses&edit=${address.id}`}
                            className="rounded-full border border-line px-2.5 py-1 text-[11px] hover:border-brand/30 hover:text-brand"
                          >
                            {shop.common.edit}
                          </Link>
                          {!address.is_default ? (
                            <form action={setDefaultAddressAction}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="address_id" value={address.id} />
                              <button type="submit" className="rounded-full border border-line px-2.5 py-1 text-[11px] hover:border-brand/30 hover:text-brand">
                                {shop.account.setDefault}
                              </button>
                            </form>
                          ) : null}
                          <form action={deleteAddressAction}>
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="address_id" value={address.id} />
                            <button
                              type="submit"
                              className="flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] text-danger hover:border-danger/30 hover:bg-danger/10"
                            >
                              <Trash2 className="h-3 w-3" /> {shop.common.delete}
                            </button>
                          </form>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed border-line bg-surface p-6 text-center text-[12px] text-muted">
                  {shop.account.noAddresses}
                </p>
              )}
            </div>
          ) : null}

          {tab === "favorites" ? (
            favorites.length ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {favorites.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    locale={locale}
                    t={t}
                    authenticated
                    isFavorite={favoriteIds.has(listing.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Heart}
                title={shop.account.noFavorites}
                body={shop.cart.emptyHint}
                href={localePath(locale, "/search")}
                label={shop.cart.startShopping}
              />
            )
          ) : null}

          {tab === "notifications" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold">{shop.account.notifications}</h2>
                {unread > 0 ? (
                  <form action={markAllNotificationsReadAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <button type="submit" className="text-[12px] font-medium text-brand hover:underline">
                      {shop.account.markAllRead}
                    </button>
                  </form>
                ) : null}
              </div>

              {notifications.length ? (
                <ul className="space-y-2">
                  {notifications.map((notification) => (
                    <li
                      key={notification.id}
                      className={cn(
                        "rounded-2xl border p-3.5",
                        notification.read_at ? "border-line bg-surface" : "border-brand/25 bg-brand-soft/50",
                      )}
                    >
                      <div className="flex flex-wrap items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <Link
                            href={notification.href ?? `/${locale}/account`}
                            className="text-[13px] font-medium hover:text-brand"
                          >
                            {notificationText(notification, shop)}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {relativeTime(notification.created_at, locale)}
                          </p>
                        </div>
                        {!notification.read_at ? (
                          <form action={markNotificationReadAction}>
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="notification_id" value={notification.id} />
                            <input type="hidden" name="next" value={`/${locale}/account?tab=notifications`} />
                            <button type="submit" className="text-[11px] font-medium text-brand hover:underline">
                              {shop.account.markRead}
                            </button>
                          </form>
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Bell}
                  title={shop.account.noNotifications}
                  body={shop.account.noNotificationsHint}
                  href={localePath(locale, "/search")}
                  label={shop.cart.startShopping}
                />
              )}
            </div>
          ) : null}

          {tab === "settings" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                  <User className="h-4 w-4 text-brand" aria-hidden="true" />
                  {shop.account.profile}
                </h2>
                <div className="mt-4">
                  <ProfileForm
                    locale={locale}
                    t={t}
                    user={{ full_name: user.full_name, email: user.email, phone: user.phone }}
                    prefs={prefs}
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-5">
                <h2 className="text-[15px] font-semibold">{shop.account.security}</h2>
                <div className="mt-3">
                  <PasswordForm locale={locale} t={t} />
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
  href,
  label,
}: {
  icon: typeof Package;
  title: string;
  body: string;
  href: string;
  label: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-canvas text-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[12px] text-muted">{body}</p>
      <Link href={href} className="mt-4 inline-block text-[12px] font-medium text-brand hover:underline">
        {label}
      </Link>
    </div>
  );
}
