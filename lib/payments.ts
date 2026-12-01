import "server-only";
import crypto from "node:crypto";
import type { PaymentMethod } from "@/lib/commerce";

/**
 * Payment provider registry.
 *
 * No real card processing is switched on by default. Cash on delivery and bank
 * transfer are offline methods that the marketplace records; "test card" is an
 * explicitly labelled sandbox method used to exercise the paid-order flow.
 *
 * To go live, add a provider adapter here (TBC Pay / BOG iPay / another PSP),
 * set PAYMENT_PROVIDER plus that provider's merchant credentials in the
 * environment, and implement createCharge()/verifyWebhook() against the
 * provider's documented API. Never store raw card data in this application.
 */

export type PaymentOption = {
  id: PaymentMethod;
  mode: "offline" | "test" | "live";
  enabled: boolean;
  /** Provider adapter key written to payments.provider. */
  provider: string;
  /** Initial payment/order payment status when the order is placed. */
  initialPaymentStatus: "unpaid" | "awaiting_payment" | "paid";
  isTest: boolean;
};

const BANK_TRANSFER_IBAN = process.env.BANK_TRANSFER_IBAN?.trim() ?? "";
const CARD_PROVIDER = process.env.PAYMENT_PROVIDER?.trim().toLowerCase() ?? "";

export function paymentOptions(): PaymentOption[] {
  const options: PaymentOption[] = [
    {
      id: "cod",
      mode: "offline",
      enabled: true,
      provider: "cod",
      initialPaymentStatus: "unpaid",
      isTest: false,
    },
    {
      id: "bank_transfer",
      mode: "offline",
      enabled: Boolean(BANK_TRANSFER_IBAN),
      provider: "bank_transfer",
      initialPaymentStatus: "awaiting_payment",
      isTest: false,
    },
    {
      id: "test_card",
      // A live PSP is only advertised once an adapter is configured; until then
      // this method is clearly a sandbox simulation.
      mode: "test",
      enabled: true,
      provider: "test",
      initialPaymentStatus: "paid",
      isTest: true,
    },
  ];
  return options;
}

export function paymentOption(method: string): PaymentOption | undefined {
  return paymentOptions().find((option) => option.id === method);
}

export function bankTransferDetails() {
  if (!BANK_TRANSFER_IBAN) return null;
  return {
    iban: BANK_TRANSFER_IBAN,
    bank: process.env.BANK_TRANSFER_BANK?.trim() || null,
    recipient: process.env.BANK_TRANSFER_RECIPIENT?.trim() || null,
  };
}

export function liveCardProviderConfigured() {
  if (!CARD_PROVIDER) return false;
  const hasCredentials =
    Boolean(process.env.PAYMENT_CLIENT_ID) && Boolean(process.env.PAYMENT_CLIENT_SECRET);
  return hasCredentials;
}

export function webhookSecretConfigured() {
  return Boolean(process.env.PAYMENT_WEBHOOK_SECRET?.trim());
}

/** HMAC-SHA256 verification helper for provider webhooks. */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.replace(/^sha256=/, "").trim();
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

/**
 * Payment status a seller/admin action implies. Cash on delivery is collected
 * when the seller marks the parcel delivered; bank transfers are confirmed by
 * an administrator; sandbox card payments are paid when the order is placed.
 */
export function paymentStatusAfterDelivery(method: string, current: string) {
  if (method === "cod" && current === "unpaid") return "paid";
  return current;
}
