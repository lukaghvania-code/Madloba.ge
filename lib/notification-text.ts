import { fmt } from "@/lib/i18n";
import type { ShopStrings } from "@/lib/i18n/shop";

export type NotificationLike = {
  type: string;
  params: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

function parseParams(raw: string | null) {
  if (!raw) return {} as Record<string, string | number>;
  try {
    const value = JSON.parse(raw) as unknown;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, string | number>;
    }
  } catch {
    /* ignore malformed params */
  }
  return {} as Record<string, string | number>;
}

/** Notification copy is stored as a type + params, so it renders in the reader's language. */
export function notificationText(notification: NotificationLike, shop: ShopStrings) {
  const params = parseParams(notification.params);
  switch (notification.type) {
    case "order_placed_buyer":
      return fmt(shop.notifications.orderPlacedBuyer, {
        order: String(params.order ?? ""),
        count: Number(params.count ?? 1),
      });
    case "order_placed_seller":
      return fmt(shop.notifications.orderPlacedSeller, {
        order: String(params.order ?? ""),
        total: String(params.total ?? ""),
      });
    case "order_status": {
      const statusKey = String(params.status ?? "pending");
      const status = (shop.status as Record<string, string>)[statusKey] ?? statusKey;
      return fmt(shop.notifications.orderStatus, { order: String(params.order ?? ""), status });
    }
    case "payment_paid":
      return fmt(shop.notifications.paymentPaid, { order: String(params.order ?? "") });
    case "seller_approved":
      return shop.notifications.sellerApproved;
    case "seller_rejected":
      return shop.notifications.sellerRejected;
    default:
      return shop.notifications.title;
  }
}
