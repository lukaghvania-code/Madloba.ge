/**
 * Shared marketplace rules: order lifecycle, money, delivery pricing and cart
 * limits. Keeping them in one module means the checkout, seller dashboard and
 * admin views all agree on what a valid transition is.
 */

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "unpaid",
  "awaiting_payment",
  "paid",
  "failed",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ["cod", "bank_transfer", "test_card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const DELIVERY_METHODS = ["delivery", "pickup"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const CART_COOKIE = "bz_cart";
export const MAX_CART_QUANTITY = 20;
export const CART_TTL_DAYS = 30;

/** Simple, configurable delivery pricing. Swap for real rate tables later. */
export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING_FEE = 8;

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function shippingFeeFor(subtotal: number, method: DeliveryMethod) {
  if (method === "pickup") return 0;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return STANDARD_SHIPPING_FEE;
}

/** Statuses a seller (or admin) may move a seller order to from `from`. */
export const SELLER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export function canSellerTransition(from: string, to: string) {
  return (SELLER_TRANSITIONS[from as OrderStatus] ?? []).includes(to as OrderStatus);
}

/**
 * Rolls several seller-order statuses into one order status for the buyer and
 * admin views. Partial fulfilment is shown as shipped/processing rather than
 * claiming the whole order is complete.
 */
export function deriveOrderStatus(statuses: string[]): OrderStatus {
  if (!statuses.length) return "pending";
  const all = (...values: string[]) => statuses.every((status) => values.includes(status));
  if (all("cancelled")) return "cancelled";
  if (all("refunded")) return "refunded";
  if (all("delivered", "cancelled")) return "delivered";
  if (statuses.some((status) => status === "shipped" || status === "delivered")) return "shipped";
  if (statuses.some((status) => status === "processing")) return "processing";
  if (statuses.some((status) => status === "confirmed")) return "confirmed";
  return "pending";
}

const ORDER_ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function newOrderNumber(date = new Date()) {
  const yy = String(date.getUTCFullYear()).slice(2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 5; i += 1) {
    suffix += ORDER_ALPHABET[Math.floor(Math.random() * ORDER_ALPHABET.length)];
  }
  return `BZ-${yy}${mm}${dd}-${suffix}`;
}

export const ORDER_STATUS_TONE: Record<
  string,
  "neutral" | "brand" | "accent" | "success" | "warning" | "danger"
> = {
  pending: "warning",
  confirmed: "brand",
  processing: "accent",
  shipped: "accent",
  delivered: "success",
  cancelled: "danger",
  refunded: "neutral",
  unpaid: "danger",
  awaiting_payment: "warning",
  paid: "success",
  failed: "danger",
  succeeded: "success",
  pending_payment: "warning",
};
