import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CheckCircle2 } from "lucide-react";
import { getShop } from "@/lib/i18n/shop";
import { localePath, normalizeLocale } from "@/lib/i18n/config";
import { requireSeller } from "@/lib/auth";
import { listNotifications, markAllNotificationsRead, unreadNotificationCount } from "@/lib/data/commerce";
import { notificationText } from "@/lib/notification-text";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/app/actions/notifications";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SellerNotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = normalizeLocale((await params).locale);
  const shop = getShop(locale);
  const { user } = await requireSeller(locale);
  const notifications = listNotifications(user.id, 50);
  const unread = unreadNotificationCount(user.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{shop.seller.notifications}</h2>
          <p className="text-[12px] text-muted">{unread ? `${unread} · ${shop.account.unread}` : shop.account.notifications}</p>
        </div>
        {unread ? (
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
                <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <Link href={notification.href ?? localePath(locale, "/dashboard")} className="text-[13px] font-medium hover:text-brand">
                    {notificationText(notification, shop)}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : locale === "ru" ? "ru-RU" : "en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(notification.created_at))}
                  </p>
                </div>
                {!notification.read_at ? (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="notification_id" value={notification.id} />
                    <input type="hidden" name="next" value={`/${locale}/dashboard/notifications`} />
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
        <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-sm font-medium">{shop.account.noNotifications}</p>
          <p className="mt-1 text-[12px] text-muted">{shop.account.noNotificationsHint}</p>
        </div>
      )}
    </div>
  );
}
